import { loadEnvConfig } from "@next/env";
import { Worker } from "bullmq";

loadEnvConfig(process.cwd());

async function main() {
  const { POST_QUEUE_NAME, getRedisConnection, getPostQueue } = await import("@/lib/jobs/queue");
  const { processScheduledPost } = await import("@/lib/jobs/publisher");
  const { reconcileDuePosts } = await import("@/lib/jobs/scheduler");

  const connection = getRedisConnection();
  if (!connection) {
    throw new Error("REDIS_URL is required to run the worker");
  }

  const queue = getPostQueue();
  const reconciled = await reconcileDuePosts();
  if (reconciled > 0) {
    console.log(`[worker] enqueued ${reconciled} overdue scheduled post(s)`);
  }

  await queue?.upsertJobScheduler(
    "due-post-reconciliation",
    { every: 60_000 },
    {
      name: "reconcile-due-posts",
      data: {},
      opts: { removeOnComplete: 100, removeOnFail: 100 },
    },
  );

  const worker = new Worker(
    POST_QUEUE_NAME,
    async (job) => {
      if (job.name === "reconcile-due-posts") {
        return reconcileDuePosts();
      }

      if (job.name === "publish-scheduled-post") {
        const attempts = job.opts.attempts ?? 1;
        const finalAttempt = job.attemptsMade + 1 >= attempts;
        return processScheduledPost(job.data.scheduledPostId, finalAttempt);
      }

      throw new Error(`Unknown job: ${job.name}`);
    },
    { connection: connection as never },
  );

  worker.on("completed", (job) => console.log(`[worker] completed ${job.name}:${job.id}`));
  worker.on("failed", (job, error) => console.error(`[worker] failed ${job?.name}:${job?.id}`, error));

  console.log("[worker] PostPilot X worker is running");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
