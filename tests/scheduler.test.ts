import { describe, expect, it } from "vitest";
import { scheduledJobId } from "../src/lib/jobs/scheduler";

describe("scheduler idempotency", () => {
  it("builds stable unique job ids from post id and scheduled time", () => {
    const date = new Date("2026-06-18T10:30:00.000Z");
    expect(scheduledJobId("post_123", date)).toBe(
      "scheduled-post-post_123-1781778600000",
    );
  });

  it("does not include colons because BullMQ rejects them in custom job ids", () => {
    const date = new Date("2026-06-18T10:30:00.000Z");
    expect(scheduledJobId("post_123", date)).not.toContain(":");
  });
});
