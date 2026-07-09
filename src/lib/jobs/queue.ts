import { Queue } from "bullmq";
import IORedis from "ioredis";

export const POST_QUEUE_NAME = "postpilot-x-posts";

let connection: IORedis | null = null;
let queue: Queue | null = null;

export function getRedisConnection() {
  if (!process.env.REDIS_URL) return null;
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
    });
  }
  return connection;
}

export function getPostQueue() {
  const redis = getRedisConnection();
  if (!redis) return null;
  if (!queue) {
    queue = new Queue(POST_QUEUE_NAME, { connection: redis as never });
  }
  return queue;
}
