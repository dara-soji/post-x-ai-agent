import { prisma } from "@/lib/db";
import { getXClientForUser } from "@/lib/x/account";
import { redactSecrets } from "@/lib/security/secrets";
import { assertPublishablePostText } from "@/lib/x/post-policy";
import { XApiError } from "@/lib/x/client";
import { publishThreadParts } from "@/lib/jobs/thread-publisher";

export async function processScheduledPost(scheduledPostId: string, finalAttempt = true) {
  const claim = await prisma.scheduledPost.updateMany({
    where: { id: scheduledPostId, status: "SCHEDULED" },
    data: { status: "POSTING", failureReason: null },
  });

  if (claim.count === 0) {
    return { skipped: true, reason: "Post was already claimed, posted, failed, or cancelled." };
  }

  const scheduled = await prisma.scheduledPost.findUniqueOrThrow({
    where: { id: scheduledPostId },
    include: {
      draftPost: { include: { mediaAssets: true, threadParts: { orderBy: { position: "asc" } } } },
      campaignSlot: { include: { campaign: true } },
      threadParts: { orderBy: { position: "asc" } },
    },
  });

  if (scheduled.campaignSlot && scheduled.campaignSlot.campaign.status !== "ACTIVE") {
    await prisma.scheduledPost.update({
      where: { id: scheduled.id },
      data: { status: "PAUSED", failureReason: "Campaign is not active." },
    });
    return { skipped: true, reason: "Campaign is not active." };
  }

  try {
    const thread = scheduled.draftPost.postType === "thread" ? scheduled.draftPost.threadParts : [];
    const texts = thread.length ? thread.map((part) => part.body) : [scheduled.draftPost.body];
    texts.forEach(assertPublishablePostText);

    let x = await getXClientForUser(scheduled.userId);
    async function post(text: string, replyToPostId?: string) {
      try {
        return await x.createPost({ text, replyToPostId });
      } catch (error) {
        if (error instanceof XApiError && error.status === 401) {
          x = await getXClientForUser(scheduled.userId, { forceRefresh: true });
          return x.createPost({ text, replyToPostId });
        }
        throw error;
      }
    }

    let result: { id: string; url: string; text: string };
    if (thread.length) {
      const root = await publishThreadParts({
        parts: thread,
        publishedParts: scheduled.threadParts,
        createPost: post,
        recordPublished: async (part) => {
          await prisma.threadPublicationPart.create({
            data: { scheduledPostId: scheduled.id, ...part },
          });
        },
      });
      result = { id: root.xPostId, url: root.postedUrl, text: root.body };
    } else {
      result = await post(scheduled.draftPost.body);
    }

    const posted = await prisma.$transaction(async (tx) => {
      const postedPost = await tx.postedPost.create({
        data: {
          userId: scheduled.userId,
          draftPostId: scheduled.draftPostId,
          scheduledPostId: scheduled.id,
          platform: "X",
          postId: result.id,
          postUrl: result.url,
        },
      });
      await tx.scheduledPost.update({
        where: { id: scheduled.id },
        data: {
          status: "POSTED",
          xPostId: result.id,
          postedUrl: result.url,
          failureReason: null,
        },
      });
      await tx.draftPost.update({
        where: { id: scheduled.draftPostId },
        data: { status: "POSTED" },
      });
      await tx.jobLog.create({
        data: {
          userId: scheduled.userId,
          scheduledPostId: scheduled.id,
          level: "info",
          message: "Published post to X.",
          metadata: { postUrl: result.url } as never,
        },
      });
      return postedPost;
    });

    return { posted };
  } catch (error) {
    let message = redactSecrets(error);
    if (scheduled.draftPost.postType === "thread") {
      const publishedCount = await prisma.threadPublicationPart.count({ where: { scheduledPostId: scheduled.id } });
      message = `Thread publishing stopped after ${publishedCount}/${scheduled.draftPost.threadParts.length} posts. ${message}`;
    }
    await prisma.scheduledPost.update({
      where: { id: scheduled.id },
      data: {
        status: finalAttempt ? "FAILED" : "SCHEDULED",
        retryCount: { increment: 1 },
        failureReason: message,
      },
    });
    await prisma.jobLog.create({
      data: {
        userId: scheduled.userId,
        scheduledPostId: scheduled.id,
        level: "error",
        message,
      },
    });
    throw error;
  }
}
