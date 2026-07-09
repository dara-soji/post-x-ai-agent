import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { publishFlowSchema } from "@/lib/validation/api";
import { enqueueScheduledPost, removeScheduledPostJob } from "@/lib/jobs/scheduler";
import { processScheduledPost } from "@/lib/jobs/publisher";
import { assertPublishablePostText } from "@/lib/x/post-policy";
import { createCampaignSlot, moveCampaignDraft } from "@/lib/campaigns/service";
import { syncCampaignSlot } from "@/lib/campaigns/scheduling";

type RouteParams = { params: Promise<{ id: string }> };

function assertPublishableDraft(draft: {
  body: string;
  postType: string;
  threadParts: Array<{ body: string }>;
}) {
  if (draft.postType === "thread") {
    if (draft.threadParts.length < 2) throw new Error("A thread requires at least two posts.");
    draft.threadParts.forEach((part) => assertPublishablePostText(part.body));
    return;
  }
  assertPublishablePostText(draft.body);
}

async function assertMutableDraft(draftId: string) {
  const activeSchedule = await prisma.scheduledPost.findFirst({
    where: {
      draftPostId: draftId,
      status: { in: ["POSTING", "POSTED"] },
    },
  });
  if (activeSchedule?.status === "POSTING") throw new Error("This post is currently publishing.");
  if (activeSchedule?.status === "POSTED") throw new Error("This post has already been posted.");
}

async function cancelDraftSchedules(draftId: string, exceptId?: string) {
  const scheduled = await prisma.scheduledPost.findMany({
    where: {
      draftPostId: draftId,
      id: exceptId ? { not: exceptId } : undefined,
      status: { in: ["SCHEDULED", "PAUSED", "FAILED"] },
    },
  });
  for (const post of scheduled) {
    await removeScheduledPostJob(post);
    await prisma.scheduledPost.update({
      where: { id: post.id },
      data: { status: "CANCELLED", campaignSlotId: post.campaignSlotId ? null : undefined },
    });
  }
}

export async function POST(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = publishFlowSchema.parse(await request.json());
    const draft = await prisma.draftPost.findFirstOrThrow({
      where: { id, userId: user.id },
      include: {
        threadParts: { orderBy: { position: "asc" } },
        campaignSlot: { include: { scheduledPost: true } },
      },
    });

    if (draft.status === "POSTED") throw new Error("This post has already been posted.");
    await assertMutableDraft(draft.id);
    assertPublishableDraft(draft);

    if (body.action !== "campaign_slot" && draft.campaignSlot) {
      throw new Error("This draft is controlled by its campaign slot.");
    }

    if (body.action === "post_now") {
      await cancelDraftSchedules(draft.id);
      await prisma.draftPost.update({ where: { id: draft.id }, data: { status: "APPROVED" } });
      const scheduledPost = await prisma.scheduledPost.create({
        data: {
          userId: user.id,
          draftPostId: draft.id,
          scheduledAt: new Date(),
          timezone: "UTC",
          idempotencyKey: `publish-now:${draft.id}:${Date.now()}`,
        },
      });
      const result = await processScheduledPost(scheduledPost.id, true);
      return { draftId: draft.id, scheduledPost, result };
    }

    if (body.action === "schedule_once") {
      const scheduledAt = new Date(body.scheduledAt);
      if (Number.isNaN(scheduledAt.getTime())) throw new Error("Invalid scheduled time.");
      if (scheduledAt.getTime() <= Date.now()) throw new Error("Choose a future date and time.");
      const scheduledPost = await prisma.$transaction(async (tx) => {
        await tx.draftPost.update({
          where: { id: draft.id },
          data: { status: "APPROVED", suggestedScheduleAt: scheduledAt },
        });
        const post = await tx.scheduledPost.create({
          data: {
            userId: user.id,
            draftPostId: draft.id,
            scheduledAt,
            timezone: body.timezone,
            idempotencyKey: `scheduled-post:${draft.id}:${scheduledAt.toISOString()}:${Date.now()}`,
          },
        });
        await tx.draftPost.update({ where: { id: draft.id }, data: { status: "SCHEDULED" } });
        return post;
      });
      await cancelDraftSchedules(draft.id, scheduledPost.id);
      await enqueueScheduledPost(scheduledPost);
      return { draftId: draft.id, scheduledPost };
    }

    const campaign = await prisma.campaign.findFirstOrThrow({
      where: { id: body.campaignId, userId: user.id },
      include: { slots: true },
    });
    let slotId = body.slotId;
    if (slotId) {
      const slot = campaign.slots.find((item) => item.id === slotId);
      if (!slot) throw new Error("Choose a valid campaign slot.");
      if (slot.draftPostId && slot.draftPostId !== draft.id) throw new Error("Choose an empty campaign slot.");
    } else {
      const slot = await createCampaignSlot({
        userId: user.id,
        campaignId: campaign.id,
        date: body.date!,
        time: body.time!,
      });
      slotId = slot.id;
    }

    await cancelDraftSchedules(draft.id);
    await prisma.draftPost.update({ where: { id: draft.id }, data: { status: "APPROVED", campaignId: campaign.id } });
    await moveCampaignDraft({
      userId: user.id,
      campaignId: campaign.id,
      draftPostId: draft.id,
      sourceSlotId: draft.campaignSlot?.id || null,
      targetSlotId: slotId,
    });
    await syncCampaignSlot(slotId);
    return { draftId: draft.id, campaignId: campaign.id, slotId };
  });
}
