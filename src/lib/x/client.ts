import { createId } from "@paralleldrive/cuid2";

export type XTokenSet = {
  accessToken: string;
  refreshToken?: string | null;
};

export type CreatePostInput = {
  text: string;
  mediaIds?: string[];
  replyToPostId?: string;
};

export class XApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown,
  ) {
    super(message);
    this.name = "XApiError";
  }
}

type XApiUser = {
  id: string;
  name?: string;
  username?: string;
};

type XApiTweet = {
  id: string;
  text: string;
  created_at?: string;
  entities?: {
    hashtags?: Array<{ tag: string }>;
  };
  public_metrics?: {
    retweet_count?: number;
    reply_count?: number;
    like_count?: number;
    quote_count?: number;
  };
};

export class XClient {
  constructor(private tokens: XTokenSet) {}

  private async requestJson<T>(url: string) {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.tokens.accessToken}`,
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new XApiError(
        `X API request failed (${response.status}): ${JSON.stringify(payload)}`,
        response.status,
        payload,
      );
    }
    return payload as T;
  }

  async createPost(input: CreatePostInput) {
    if (process.env.X_MOCK_POSTING === "true") {
      const id = `mock_${createId()}`;
      return {
        id,
        text: input.text,
        url: `https://x.com/mock/status/${id}`,
      };
    }

    const body: Record<string, unknown> = { text: input.text };
    if (input.mediaIds?.length) {
      body.media = { media_ids: input.mediaIds };
    }
    if (input.replyToPostId) {
      body.reply = { in_reply_to_tweet_id: input.replyToPostId };
    }

    const response = await fetch("https://api.x.com/2/tweets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.tokens.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new XApiError(
        `X API post failed (${response.status}): ${JSON.stringify(payload)}`,
        response.status,
        payload,
      );
    }

    const id = payload?.data?.id as string;
    return {
      id,
      text: payload?.data?.text as string,
      url: `https://x.com/i/web/status/${id}`,
    };
  }

  async uploadImage(file: Blob, mimeType: string) {
    const form = new FormData();
    form.set("media", file);
    form.set("media_category", "tweet_image");
    form.set("media_type", mimeType);

    const response = await fetch("https://api.x.com/2/media/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.tokens.accessToken}`,
      },
      body: form,
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new XApiError(
        `X media upload failed (${response.status}): ${JSON.stringify(payload)}`,
        response.status,
        payload,
      );
    }

    return payload?.data?.id as string;
  }

  async getAuthenticatedUser() {
    const payload = await this.requestJson<{ data?: XApiUser }>(
      "https://api.x.com/2/users/me?user.fields=username,name",
    );
    if (!payload.data?.id) {
      throw new Error(`X profile response missing user id: ${JSON.stringify(payload)}`);
    }
    return payload.data;
  }

  async getUserTweets(userId: string, maxResults = 25) {
    const params = new URLSearchParams({
      max_results: String(Math.min(Math.max(maxResults, 5), 100)),
      "tweet.fields": "created_at,entities,public_metrics",
      exclude: "retweets,replies",
    });
    const payload = await this.requestJson<{ data?: XApiTweet[] }>(
      `https://api.x.com/2/users/${userId}/tweets?${params}`,
    );
    return payload.data ?? [];
  }
}
