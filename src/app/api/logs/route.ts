import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";

export async function GET() {
  return withApiUser(async (user) => ({
    logs: await prisma.jobLog.findMany({
      where: { OR: [{ userId: user.id }, { userId: null }] },
      include: { scheduledPost: { include: { draftPost: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  }));
}
