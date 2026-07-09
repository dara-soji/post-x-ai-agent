import { prisma } from "@/lib/db";
import { getPostQueue } from "@/lib/jobs/queue";
import type { ScheduledPost } from "@/generated/prisma/client";

export function scheduledJobId(id: string, scheduledAt: Date) {
  return `scheduled-post-${id}-${scheduledAt.getTime()}`;
}

export async function enqueueScheduledPost(post: Pick<ScheduledPost, "id" | "scheduledAt" | "userId">) {
  const queue = getPostQueue();
  if (!queue) {
    await prisma.jobLog.create({
      data: {
        userId: post.userId,
        scheduledPostId: post.id,
        level: "warn",
        message: "Redis is not configured; scheduled post was saved but not enqueued.",
      },
    });
    return null;
  }

  const delay = Math.max(0, post.scheduledAt.getTime() - Date.now());
  return queue.add(
    "publish-scheduled-post",
    { scheduledPostId: post.id },
    {
      jobId: scheduledJobId(post.id, post.scheduledAt),
      delay,
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
      removeOnComplete: 500,
      removeOnFail: 1000,
    },
  );
}

export async function removeScheduledPostJob(post: Pick<ScheduledPost, "id" | "scheduledAt">) {
  const queue = getPostQueue();
  if (!queue) return false;
  const job = await queue.getJob(scheduledJobId(post.id, post.scheduledAt));
  if (!job) return false;
  try {
    await job.remove();
    return true;
  } catch {
    return false;
  }
}

export async function reconcileDuePosts() {
  const duePosts = await prisma.scheduledPost.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: new Date() },
    },
    take: 100,
    orderBy: { scheduledAt: "asc" },
  });

  await Promise.all(duePosts.map((post) => enqueueScheduledPost(post)));
  await completeEndedCampaigns();
  return duePosts.length;
}

export async function completeEndedCampaigns() {
  const campaigns = await prisma.campaign.findMany({
    where: { status: "ACTIVE", endsOn: { lt: new Date() } },
    include: { slots: { include: { scheduledPost: true } } },
  });
  const completed = campaigns.filter((campaign) =>
    campaign.slots.every((slot) =>
      !slot.scheduledPost || ["POSTED", "FAILED", "CANCELLED"].includes(slot.scheduledPost.status),
    ),
  );
  await Promise.all(
    completed.map((campaign) =>
      prisma.campaign.update({ where: { id: campaign.id }, data: { status: "COMPLETED" } }),
    ),
  );
  return completed.length;
}
