import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { scheduledMoveSchema } from "@/lib/validation/api";
import { enqueueScheduledPost, removeScheduledPostJob } from "@/lib/jobs/scheduler";
import { syncCampaignSlot } from "@/lib/campaigns/scheduling";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = scheduledMoveSchema.parse(await request.json());
    const scheduledAt = new Date(body.scheduledAt);
    if (scheduledAt <= new Date()) throw new Error("Scheduled time must be in the future.");
    const post = await prisma.scheduledPost.findFirstOrThrow({
      where: { id, userId: user.id },
      include: { campaignSlot: true },
    });
    if (["POSTING", "POSTED"].includes(post.status)) throw new Error("Publishing or posted cards cannot be moved.");

    await prisma.scheduledPost.update({ where: { id: post.id }, data: { status: "PAUSED" } });
    await removeScheduledPostJob(post);

    if (post.campaignSlot) {
      await prisma.campaignSlot.update({
        where: { id: post.campaignSlot.id },
        data: { plannedAt: scheduledAt, needsReschedule: false, rescheduleReason: null },
      });
      await syncCampaignSlot(post.campaignSlot.id);
    } else {
      const updated = await prisma.scheduledPost.update({
        where: { id: post.id },
        data: { scheduledAt, status: "SCHEDULED", failureReason: null },
      });
      await enqueueScheduledPost(updated);
    }
    return { ok: true };
  });
}
