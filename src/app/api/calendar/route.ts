import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";

export async function GET() {
  return withApiUser(async (user) => ({
    scheduledPosts: await prisma.scheduledPost.findMany({
      where: { userId: user.id },
      include: { draftPost: true },
      orderBy: { scheduledAt: "asc" },
    }),
    campaignSlots: await prisma.campaignSlot.findMany({
      where: { campaign: { userId: user.id } },
      include: { campaign: true, draftPost: true, scheduledPost: true },
      orderBy: { plannedAt: "asc" },
    }),
  }));
}
