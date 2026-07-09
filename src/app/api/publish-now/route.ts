import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { scoreSchema } from "@/lib/validation/api";
import { processScheduledPost } from "@/lib/jobs/publisher";
import { assertPublishablePostText } from "@/lib/x/post-policy";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = scoreSchema.parse(await request.json());
    const draft = await prisma.draftPost.findFirstOrThrow({
      where: { id: body.draftPostId, userId: user.id },
      include: { threadParts: { orderBy: { position: "asc" } } },
    });
    if (draft.postType === "thread") {
      if (draft.threadParts.length < 2) throw new Error("A thread requires at least two posts.");
      draft.threadParts.forEach((part) => assertPublishablePostText(part.body));
    } else {
      assertPublishablePostText(draft.body);
    }
    const scheduledPost = await prisma.scheduledPost.create({
      data: {
        userId: user.id,
        draftPostId: draft.id,
        scheduledAt: new Date(),
        timezone: "UTC",
        idempotencyKey: `publish-now:${draft.id}:${Date.now()}`,
      },
    });
    return processScheduledPost(scheduledPost.id, true);
  });
}
