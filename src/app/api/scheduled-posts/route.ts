import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { scheduleSchema } from "@/lib/validation/api";
import { enqueueScheduledPost } from "@/lib/jobs/scheduler";
import { assertPublishablePostText } from "@/lib/x/post-policy";

export async function GET() {
  return withApiUser(async (user) => ({
    scheduledPosts: await prisma.scheduledPost.findMany({
      where: { userId: user.id },
      include: { draftPost: true },
      orderBy: { scheduledAt: "asc" },
    }),
  }));
}

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = scheduleSchema.parse(await request.json());
    const draft = await prisma.draftPost.findFirstOrThrow({
      where: { id: body.draftPostId, userId: user.id },
      include: { threadParts: { orderBy: { position: "asc" } } },
    });
    if (draft.campaignId) {
      throw new Error("Campaign drafts must be scheduled from their campaign board.");
    }
    if (draft.postType === "thread") {
      if (draft.threadParts.length < 2) throw new Error("A thread requires at least two posts.");
      draft.threadParts.forEach((part) => assertPublishablePostText(part.body));
    } else {
      assertPublishablePostText(draft.body);
    }
    const scheduledAt = new Date(body.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) throw new Error("Invalid scheduled time");
    const idempotencyKey = `scheduled-post:${draft.id}:${scheduledAt.toISOString()}`;

    const scheduledPost = await prisma.scheduledPost.upsert({
      where: { idempotencyKey },
      update: {
        timezone: body.timezone,
        status: "SCHEDULED",
        failureReason: null,
      },
      create: {
        userId: user.id,
        draftPostId: draft.id,
        scheduledAt,
        timezone: body.timezone,
        idempotencyKey,
      },
    });
    await prisma.draftPost.update({
      where: { id: draft.id },
      data: { status: "SCHEDULED" },
    });
    await enqueueScheduledPost(scheduledPost);
    return { scheduledPost };
  });
}
