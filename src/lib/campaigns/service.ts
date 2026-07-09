import "server-only";

import { prisma } from "@/lib/db";
import { campaignSchema } from "@/lib/validation/api";
import { dateOnly, generateCampaignSlotTimes, zonedCampaignDate } from "@/lib/campaigns/slots";
import { pauseSlotSchedule, syncCampaignSlot } from "@/lib/campaigns/scheduling";

type CampaignInput = {
  name: string;
  purpose: string;
  startsOn: string;
  endsOn: string;
  postsPerWeek: number;
  postingDays: number[];
  defaultPostTime: string;
  timezone: string;
};

function campaignDates(input: CampaignInput) {
  return {
    startsOn: zonedCampaignDate(input.startsOn, "00:00", input.timezone),
    endsOn: zonedCampaignDate(input.endsOn, "23:59", input.timezone),
  };
}

export async function createCampaign(userId: string, raw: CampaignInput) {
  const input = campaignSchema.parse(raw);
  const times = generateCampaignSlotTimes(input);
  if (!times.length) throw new Error("The selected date range and posting days do not produce any campaign slots.");
  const dates = campaignDates(input);
  return prisma.campaign.create({
    data: {
      userId,
      ...input,
      ...dates,
      postingDays: [...input.postingDays].sort(),
      slots: { create: times.map((plannedAt) => ({ plannedAt })) },
    },
    include: { slots: { orderBy: { plannedAt: "asc" } } },
  });
}

export async function updateCampaign(userId: string, campaignId: string, raw: Partial<CampaignInput>) {
  const existing = await prisma.campaign.findFirstOrThrow({
    where: { id: campaignId, userId },
    include: { slots: true },
  });
  const current = {
    name: existing.name,
    purpose: existing.purpose,
    startsOn: dateOnly(existing.startsOn, existing.timezone),
    endsOn: dateOnly(existing.endsOn, existing.timezone),
    postsPerWeek: existing.postsPerWeek,
    postingDays: existing.postingDays,
    defaultPostTime: existing.defaultPostTime,
    timezone: existing.timezone,
  };
  const input = campaignSchema.parse({ ...current, ...raw });
  const dates = campaignDates(input);
  const expected = generateCampaignSlotTimes(input);
  if (!expected.length) throw new Error("The selected date range and posting days do not produce any campaign slots.");
  const filled = existing.slots.filter((slot) => slot.draftPostId);
  const preserved = existing.slots.filter((slot) => slot.draftPostId || slot.isManual);
  const preservedCounts = preserved.reduce((counts, slot) => {
    const key = slot.plannedAt.toISOString();
    counts.set(key, (counts.get(key) || 0) + 1);
    return counts;
  }, new Map<string, number>());

  await prisma.$transaction(async (tx) => {
    await tx.campaign.update({
      where: { id: existing.id },
      data: { ...input, ...dates, postingDays: [...input.postingDays].sort() },
    });
    await tx.campaignSlot.deleteMany({
      where: {
        campaignId: existing.id,
        draftPostId: null,
        isManual: false,
        plannedAt: { gt: new Date() },
      },
    });
    const retainedCounts = new Map(preservedCounts);
    const toCreate = expected.filter((date) => {
      if (date <= new Date()) return false;
      const key = date.toISOString();
      const retained = retainedCounts.get(key) || 0;
      if (!retained) return true;
      retainedCounts.set(key, retained - 1);
      return false;
    });
    if (toCreate.length) {
      await tx.campaignSlot.createMany({
        data: toCreate.map((plannedAt) => ({ campaignId: existing.id, plannedAt })),
      });
    }
    for (const slot of preserved) {
      const outsideRange = slot.plannedAt < dates.startsOn || slot.plannedAt > dates.endsOn;
      await tx.campaignSlot.update({
        where: { id: slot.id },
        data: {
          needsReschedule: outsideRange,
          rescheduleReason: outsideRange
            ? "This slot is outside the updated campaign dates."
            : null,
        },
      });
    }
  });

  if (existing.status === "ACTIVE") {
    for (const slot of filled) await syncCampaignSlot(slot.id);
  }
  return prisma.campaign.findUniqueOrThrow({ where: { id: existing.id }, include: { slots: true } });
}

export async function moveCampaignDraft({
  userId,
  campaignId,
  draftPostId,
  sourceSlotId,
  targetSlotId,
}: {
  userId: string;
  campaignId: string;
  draftPostId: string;
  sourceSlotId?: string | null;
  targetSlotId?: string | null;
}) {
  const draft = await prisma.draftPost.findFirstOrThrow({
    where: { id: draftPostId, userId },
    include: { campaignSlot: true },
  });
  const source = sourceSlotId
    ? await prisma.campaignSlot.findFirstOrThrow({
        where: { id: sourceSlotId, campaignId, campaign: { userId }, draftPostId: draft.id },
        include: { scheduledPost: true },
      })
    : null;
  if (draft.campaignSlot && draft.campaignSlot.id !== source?.id) {
    throw new Error("This draft is already allocated to another campaign slot.");
  }
  if (!source && ["SCHEDULED", "POSTED"].includes(draft.status)) {
    throw new Error("Scheduled or posted drafts cannot be allocated to a campaign slot.");
  }
  const target = targetSlotId
    ? await prisma.campaignSlot.findFirstOrThrow({
        where: { id: targetSlotId, campaignId, campaign: { userId } },
        include: { scheduledPost: true },
      })
    : null;

  for (const slot of [source, target]) {
    if (slot?.scheduledPost && ["POSTING", "POSTED"].includes(slot.scheduledPost.status)) {
      throw new Error("Publishing or posted cards cannot be moved.");
    }
  }
  if (source) await pauseSlotSchedule(source.id);
  if (target && target.id !== source?.id) await pauseSlotSchedule(target.id);

  const displacedDraftId = target?.draftPostId && target.draftPostId !== draft.id ? target.draftPostId : null;
  await prisma.$transaction(async (tx) => {
    if (source) await tx.campaignSlot.update({ where: { id: source.id }, data: { draftPostId: null } });
    if (target && target.id !== source?.id) {
      await tx.campaignSlot.update({ where: { id: target.id }, data: { draftPostId: null } });
    }
    if (source && displacedDraftId) {
      await tx.campaignSlot.update({
        where: { id: source.id },
        data: { draftPostId: displacedDraftId, needsReschedule: false, rescheduleReason: null },
      });
      await tx.draftPost.update({
        where: { id: displacedDraftId },
        data: { suggestedScheduleAt: source.plannedAt },
      });
    }
    if (target) {
      await tx.campaignSlot.update({
        where: { id: target.id },
        data: { draftPostId: draft.id, needsReschedule: false, rescheduleReason: null },
      });
      await tx.draftPost.update({
        where: { id: draft.id },
        data: { campaignId, suggestedScheduleAt: target.plannedAt },
      });
    } else {
      await tx.draftPost.update({
        where: { id: draft.id },
        data: { suggestedScheduleAt: null },
      });
    }
    if (displacedDraftId && !source) {
      await tx.draftPost.update({
        where: { id: displacedDraftId },
        data: { suggestedScheduleAt: null },
      });
    }
  });

  if (!target && draft.status === "SCHEDULED") {
    await prisma.draftPost.update({ where: { id: draft.id }, data: { status: "APPROVED" } });
  }
  if (displacedDraftId && !source) {
    await prisma.draftPost.updateMany({
      where: { id: displacedDraftId, status: "SCHEDULED" },
      data: { status: "APPROVED" },
    });
  }
  for (const slotId of new Set([source?.id, target?.id].filter((id): id is string => Boolean(id)))) {
    await syncCampaignSlot(slotId);
  }
}

function assertDateInCampaign(date: string, campaign: { startsOn: Date; endsOn: Date; timezone: string }) {
  const startsOn = dateOnly(campaign.startsOn, campaign.timezone);
  const endsOn = dateOnly(campaign.endsOn, campaign.timezone);
  if (date < startsOn || date > endsOn) {
    throw new Error(`Campaign slots must be between ${startsOn} and ${endsOn}.`);
  }
}

export async function createCampaignSlot({
  userId,
  campaignId,
  date,
  time,
}: {
  userId: string;
  campaignId: string;
  date: string;
  time: string;
}) {
  const campaign = await prisma.campaign.findFirstOrThrow({ where: { id: campaignId, userId } });
  assertDateInCampaign(date, campaign);
  return prisma.campaignSlot.create({
    data: {
      campaignId: campaign.id,
      plannedAt: zonedCampaignDate(date, time, campaign.timezone),
      isManual: true,
    },
    include: { draftPost: true, scheduledPost: true },
  });
}

export async function updateCampaignSlotTime({
  userId,
  campaignId,
  slotId,
  date,
  time,
}: {
  userId: string;
  campaignId: string;
  slotId: string;
  date?: string;
  time?: string;
}) {
  const slot = await prisma.campaignSlot.findFirstOrThrow({
    where: { id: slotId, campaignId, campaign: { userId } },
    include: { campaign: true, scheduledPost: true },
  });
  if (slot.scheduledPost && ["POSTING", "POSTED"].includes(slot.scheduledPost.status)) {
    throw new Error("Publishing or posted campaign slots cannot be rescheduled.");
  }

  if (slot.scheduledPost) await pauseSlotSchedule(slot.id);
  const nextDate = date || dateOnly(slot.plannedAt, slot.campaign.timezone);
  const nextTime = time || new Intl.DateTimeFormat("en-GB", {
    timeZone: slot.campaign.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(slot.plannedAt);
  assertDateInCampaign(nextDate, slot.campaign);
  const plannedAt = zonedCampaignDate(nextDate, nextTime, slot.campaign.timezone);
  const updated = await prisma.$transaction(async (tx) => {
    const nextSlot = await tx.campaignSlot.update({
      where: { id: slot.id },
      data: { plannedAt, isManual: true, needsReschedule: false, rescheduleReason: null },
      include: { draftPost: true, scheduledPost: true },
    });
    if (slot.draftPostId) {
      await tx.draftPost.update({
        where: { id: slot.draftPostId },
        data: { suggestedScheduleAt: plannedAt },
      });
    }
    return nextSlot;
  });
  await syncCampaignSlot(slot.id);
  return updated;
}

export async function deleteCampaignSlot({
  userId,
  campaignId,
  slotId,
}: {
  userId: string;
  campaignId: string;
  slotId: string;
}) {
  const slot = await prisma.campaignSlot.findFirstOrThrow({
    where: { id: slotId, campaignId, campaign: { userId } },
    include: { scheduledPost: true, draftPost: true },
  });
  if (slot.scheduledPost && ["POSTING", "POSTED"].includes(slot.scheduledPost.status)) {
    throw new Error("Publishing or posted campaign slots cannot be deleted.");
  }
  if (slot.scheduledPost) await pauseSlotSchedule(slot.id, true);
  await prisma.$transaction(async (tx) => {
    await tx.campaignSlot.delete({ where: { id: slot.id } });
    if (slot.draftPostId) {
      await tx.draftPost.update({
        where: { id: slot.draftPostId },
        data: {
          suggestedScheduleAt: null,
          status: slot.draftPost?.status === "SCHEDULED" ? "APPROVED" : undefined,
        },
      });
    }
  });
  return { draft: slot.draftPost };
}
