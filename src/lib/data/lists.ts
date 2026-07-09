import "server-only";

import { prisma } from "@/lib/db";

export async function getInbox(userId: string) {
  return prisma.contentInput.findMany({
    where: { userId },
    include: {
      mediaAssets: true,
      drafts: true,
      campaign: true,
      compositions: { orderBy: { version: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getDrafts(userId: string) {
  return prisma.draftPost.findMany({
    where: { userId },
    include: { contentInput: true, qualityScores: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getDraft(userId: string, id: string) {
  return prisma.draftPost.findFirstOrThrow({
    where: { userId, id },
    include: {
      contentInput: true,
      mediaAssets: true,
      qualityScores: { orderBy: { createdAt: "desc" } },
      scheduledPosts: { orderBy: { scheduledAt: "asc" } },
      campaignSlot: { include: { campaign: true } },
      threadParts: { orderBy: { position: "asc" } },
    },
  });
}

export async function getScheduled(userId: string) {
  return prisma.scheduledPost.findMany({
    where: { userId },
    include: { draftPost: true, campaignSlot: { include: { campaign: true } } },
    orderBy: { scheduledAt: "asc" },
  });
}

export async function getPosted(userId: string) {
  return prisma.postedPost.findMany({
    where: { userId },
    include: { draftPost: true },
    orderBy: { postedAt: "desc" },
  });
}

export async function getCampaigns(userId: string) {
  return prisma.campaign.findMany({
    where: { userId },
    include: {
      _count: { select: { inputs: true, drafts: true, slots: true } },
      slots: { include: { draftPost: true, scheduledPost: true }, orderBy: { plannedAt: "asc" } },
    },
    orderBy: [{ startsOn: "asc" }, { createdAt: "desc" }],
  });
}
