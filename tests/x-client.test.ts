import { afterEach, describe, expect, it, vi } from "vitest";
import { XApiError, XClient } from "../src/lib/x/client";

describe("X client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.X_MOCK_POSTING;
  });

  it("constructs an official v2 tweet request", async () => {
    process.env.X_MOCK_POSTING = "false";
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: { id: "123", text: "hello X" } }),
    })) as unknown as typeof fetch;
    vi.stubGlobal("fetch", fetchMock);

    const client = new XClient({ accessToken: "token_123" });
    const result = await client.createPost({ text: "hello X", mediaIds: ["media_1"] });

    expect(result.url).toBe("https://x.com/i/web/status/123");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.x.com/2/tweets",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer token_123" }),
        body: JSON.stringify({ text: "hello X", media: { media_ids: ["media_1"] } }),
      }),
    );
  });

  it("supports mock posting for local development", async () => {
    process.env.X_MOCK_POSTING = "true";
    const client = new XClient({ accessToken: "unused" });
    const result = await client.createPost({ text: "mock me" });
    expect(result.url).toContain("https://x.com/mock/status/mock_");
  });

  it("creates replies for later thread parts", async () => {
    process.env.X_MOCK_POSTING = "false";
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: { id: "reply_1", text: "part two" } }),
    })) as unknown as typeof fetch;
    vi.stubGlobal("fetch", fetchMock);

    const client = new XClient({ accessToken: "token_123" });
    await client.createPost({ text: "part two", replyToPostId: "root_1" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.x.com/2/tweets",
      expect.objectContaining({
        body: JSON.stringify({
          text: "part two",
          reply: { in_reply_to_tweet_id: "root_1" },
        }),
      }),
    );
  });

  it("throws status-aware errors for failed post requests", async () => {
    process.env.X_MOCK_POSTING = "false";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ title: "Unauthorized" }),
      })) as unknown as typeof fetch,
    );

    const client = new XClient({ accessToken: "expired" });
    await expect(client.createPost({ text: "hello X" })).rejects.toMatchObject({
      name: "XApiError",
      status: 401,
    } satisfies Partial<XApiError>);
  });
});
