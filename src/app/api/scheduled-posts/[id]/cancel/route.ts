import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { removeScheduledPostJob } from "@/lib/jobs/scheduler";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const ownedPost = await prisma.scheduledPost.findFirstOrThrow({
      where: { id, userId: user.id },
    });
    const scheduledPost = await prisma.scheduledPost.update({
      where: { id: ownedPost.id },
      data: { status: "CANCELLED" },
    });
    await removeScheduledPostJob(ownedPost);
    await prisma.draftPost.update({
      where: { id: scheduledPost.draftPostId },
      data: { status: "CANCELLED" },
    });
    return { scheduledPost };
  });
}
