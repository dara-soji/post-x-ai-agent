import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { enqueueScheduledPost } from "@/lib/jobs/scheduler";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const ownedPost = await prisma.scheduledPost.findFirstOrThrow({
      where: { id, userId: user.id, status: "FAILED" },
    });
    const scheduledPost = await prisma.scheduledPost.update({
      where: { id: ownedPost.id },
      data: {
        status: "SCHEDULED",
        scheduledAt: new Date(),
        failureReason: null,
      },
    });
    await enqueueScheduledPost(scheduledPost);
    return { scheduledPost };
  });
}
