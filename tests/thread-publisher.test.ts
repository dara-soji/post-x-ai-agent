import { describe, expect, it, vi } from "vitest";
import { publishThreadParts } from "../src/lib/jobs/thread-publisher";

describe("thread publisher", () => {
  it("publishes an ordered reply chain", async () => {
    const createPost = vi.fn(async (body: string, replyToPostId?: string) => ({
      id: `id-${body}`,
      url: `https://x.test/${body}`,
      text: body,
      replyToPostId,
    }));
    const recorded: Array<{ position: number; xPostId: string }> = [];

    const root = await publishThreadParts({
      parts: [{ position: 0, body: "one" }, { position: 1, body: "two" }, { position: 2, body: "three" }],
      publishedParts: [],
      createPost,
      recordPublished: async (part) => { recorded.push(part); },
    });

    expect(root.xPostId).toBe("id-one");
    expect(createPost).toHaveBeenNthCalledWith(1, "one", undefined);
    expect(createPost).toHaveBeenNthCalledWith(2, "two", "id-one");
    expect(createPost).toHaveBeenNthCalledWith(3, "three", "id-two");
    expect(recorded).toHaveLength(3);
  });

  it("resumes after the last persisted part without duplicating earlier posts", async () => {
    const createPost = vi.fn(async (body: string, replyToPostId?: string) => ({
      id: `id-${body}`,
      url: `https://x.test/${body}`,
      text: body,
      replyToPostId,
    }));

    await publishThreadParts({
      parts: [{ position: 0, body: "one" }, { position: 1, body: "two" }, { position: 2, body: "three" }],
      publishedParts: [
        { position: 0, body: "one", xPostId: "existing-one", postedUrl: "https://x.test/one" },
        { position: 1, body: "two", xPostId: "existing-two", postedUrl: "https://x.test/two" },
      ],
      createPost,
      recordPublished: async () => undefined,
    });

    expect(createPost).toHaveBeenCalledTimes(1);
    expect(createPost).toHaveBeenCalledWith("three", "existing-two");
  });
});
