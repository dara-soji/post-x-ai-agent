import "server-only";

import { endOfDay, startOfDay } from "date-fns";
import { prisma } from "@/lib/db";

export async function getDashboardData(userId: string) {
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());

  const [
    todaysScheduled,
    pendingDrafts,
    approvedScheduled,
    failedPosts,
    recentInputs,
    latestCampaign,
    jobLogs,
  ] = await Promise.all([
    prisma.scheduledPost.findMany({
      where: { userId, scheduledAt: { gte: todayStart, lte: todayEnd } },
      include: { draftPost: true },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.draftPost.findMany({
      where: { userId, status: { in: ["NEEDS_REVIEW", "AI_GENERATED", "EDITED"] } },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    prisma.scheduledPost.findMany({
      where: { userId, status: "SCHEDULED" },
      include: { draftPost: true },
      orderBy: { scheduledAt: "asc" },
      take: 8,
    }),
    prisma.scheduledPost.findMany({
      where: { userId, status: "FAILED" },
      include: { draftPost: true },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    prisma.contentInput.findMany({
      where: { userId },
      include: { mediaAssets: true, drafts: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.campaign.findFirst({
      where: { userId, status: { in: ["ACTIVE", "DRAFT", "PAUSED"] }, endsOn: { gte: todayStart } },
      include: { slots: { include: { draftPost: true }, orderBy: { plannedAt: "asc" }, take: 7 } },
      orderBy: [{ status: "asc" }, { startsOn: "asc" }],
    }),
    prisma.jobLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    todaysScheduled,
    pendingDrafts,
    approvedScheduled,
    failedPosts,
    recentInputs,
    latestCampaign,
    jobLogs,
  };
}
