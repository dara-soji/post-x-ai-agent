import "server-only";

import { prisma } from "@/lib/db";
import { enqueueScheduledPost, removeScheduledPostJob } from "@/lib/jobs/scheduler";

export async function pauseSlotSchedule(slotId: string, detach = false) {
  const scheduled = await prisma.scheduledPost.findUnique({ where: { campaignSlotId: slotId } });
  if (!scheduled || scheduled.status === "POSTED") return;
  if (scheduled.status === "POSTING") throw new Error("A post that is currently publishing cannot be moved.");
  if (scheduled.status === "CANCELLED") {
    if (detach) {
      await prisma.scheduledPost.update({
        where: { id: scheduled.id },
        data: { campaignSlotId: null },
      });
    }
    return;
  }

  await prisma.scheduledPost.update({
    where: { id: scheduled.id },
    data: {
      status: detach ? "CANCELLED" : "PAUSED",
      campaignSlotId: detach ? null : undefined,
    },
  });
  await removeScheduledPostJob(scheduled);
}

export async function syncCampaignSlot(slotId: string) {
  const slot = await prisma.campaignSlot.findUniqueOrThrow({
    where: { id: slotId },
    include: { campaign: true, draftPost: true, scheduledPost: true },
  });

  if (!slot.draftPost) {
    if (slot.scheduledPost) await pauseSlotSchedule(slot.id, true);
    return null;
  }

  if (slot.scheduledPost && !["POSTING", "POSTED"].includes(slot.scheduledPost.status)) {
    await prisma.scheduledPost.update({
      where: { id: slot.scheduledPost.id },
      data: {
        draftPostId: slot.draftPost.id,
        scheduledAt: slot.plannedAt,
        timezone: slot.campaign.timezone,
      },
    });
  }

  if (slot.scheduledPost?.status === "POSTING" || slot.scheduledPost?.status === "POSTED") {
    if (slot.needsReschedule || slot.rescheduleReason) {
      await prisma.campaignSlot.update({
        where: { id: slot.id },
        data: { needsReschedule: false, rescheduleReason: null },
      });
    }
    return slot.scheduledPost;
  }

  const eligibleStatus = slot.draftPost && ["APPROVED", "SCHEDULED"].includes(slot.draftPost.status);
  const inFuture = slot.plannedAt.getTime() > Date.now();
  const eligible = slot.campaign.status === "ACTIVE" && eligibleStatus && inFuture && !slot.needsReschedule;

  if (!eligible) {
    if (slot.scheduledPost?.status === "SCHEDULED") await pauseSlotSchedule(slot.id);
    if (slot.draftPost && !inFuture) {
      await prisma.campaignSlot.update({
        where: { id: slot.id },
        data: { needsReschedule: true, rescheduleReason: "This campaign slot is overdue." },
      });
    }
    return null;
  }

  if (slot.scheduledPost?.status === "SCHEDULED") await pauseSlotSchedule(slot.id);

  const scheduledPost = await prisma.scheduledPost.upsert({
    where: { idempotencyKey: `campaign-slot:${slot.id}` },
    update: {
      campaignSlotId: slot.id,
      draftPostId: slot.draftPost!.id,
      scheduledAt: slot.plannedAt,
      timezone: slot.campaign.timezone,
      status: "SCHEDULED",
      failureReason: null,
    },
    create: {
      userId: slot.campaign.userId,
      draftPostId: slot.draftPost!.id,
      campaignSlotId: slot.id,
      scheduledAt: slot.plannedAt,
      timezone: slot.campaign.timezone,
      idempotencyKey: `campaign-slot:${slot.id}`,
    },
  });
  await prisma.draftPost.update({ where: { id: slot.draftPost!.id }, data: { status: "SCHEDULED" } });
  await enqueueScheduledPost(scheduledPost);
  return scheduledPost;
}

export async function activateCampaign(campaignId: string, userId: string) {
  const campaign = await prisma.campaign.findFirstOrThrow({
    where: { id: campaignId, userId },
    include: { slots: { where: { draftPostId: { not: null } } } },
  });
  if (["ARCHIVED", "COMPLETED"].includes(campaign.status)) {
    throw new Error("Archived or completed campaigns cannot be activated.");
  }
  await prisma.campaign.update({ where: { id: campaign.id }, data: { status: "ACTIVE" } });
  for (const slot of campaign.slots) await syncCampaignSlot(slot.id);
}

export async function pauseCampaign(campaignId: string, userId: string) {
  const campaign = await prisma.campaign.findFirstOrThrow({
    where: { id: campaignId, userId },
    include: { slots: { include: { scheduledPost: true } } },
  });
  await prisma.campaign.update({ where: { id: campaign.id }, data: { status: "PAUSED" } });
  for (const slot of campaign.slots) {
    if (slot.scheduledPost?.status === "SCHEDULED") await pauseSlotSchedule(slot.id);
  }
}
