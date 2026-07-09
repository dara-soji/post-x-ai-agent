import "server-only";

import { prisma } from "@/lib/db";
import { getXClientForUser } from "@/lib/x/account";

type TweetSignal = {
  id: string;
  text: string;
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

export type XTrendCandidate = {
  name: string;
  description: string;
  relevanceScore: number;
};

const stopwords = new Set([
  "about",
  "after",
  "again",
  "also",
  "because",
  "before",
  "being",
  "between",
  "could",
  "every",
  "from",
  "have",
  "into",
  "just",
  "like",
  "more",
  "most",
  "need",
  "only",
  "over",
  "people",
  "should",
  "than",
  "that",
  "their",
  "there",
  "these",
  "they",
  "this",
  "what",
  "when",
  "where",
  "which",
  "with",
  "your",
]);

function engagement(tweet: TweetSignal) {
  const metrics = tweet.public_metrics;
  if (!metrics) return 0;
  return (
    (metrics.like_count ?? 0) +
    (metrics.reply_count ?? 0) * 2 +
    (metrics.retweet_count ?? 0) * 2 +
    (metrics.quote_count ?? 0) * 2
  );
}

function normalizeTopic(value: string) {
  return value
    .replace(/^#/, "")
    .replaceAll(/[_-]+/g, " ")
    .replaceAll(/[^\p{L}\p{N}\s]/gu, "")
    .trim()
    .replaceAll(/\s+/g, " ");
}

function tokenize(text: string) {
  return text
    .replaceAll(/https?:\/\/\S+/g, " ")
    .replaceAll(/@\w+/g, " ")
    .toLowerCase()
    .split(/[^\p{L}\p{N}#]+/u)
    .map((word) => word.trim())
    .filter((word) => word.length > 3 && !stopwords.has(word) && !/^\d+$/.test(word));
}

export function extractXTrendCandidates(tweets: TweetSignal[], limit = 8): XTrendCandidate[] {
  const scores = new Map<string, { display: string; score: number; examples: string[] }>();

  for (const tweet of tweets) {
    const weight = 1 + Math.min(engagement(tweet), 50) / 25;
    const hashtags = new Set([
      ...(tweet.entities?.hashtags?.map((hashtag) => hashtag.tag) ?? []),
      ...Array.from(tweet.text.matchAll(/#([\p{L}\p{N}_]+)/gu), (match) => match[1]),
    ]);

    for (const hashtag of hashtags) {
      const display = normalizeTopic(hashtag);
      if (!display) continue;
      const key = display.toLowerCase();
      const current = scores.get(key) ?? { display: `#${display.replaceAll(/\s+/g, "")}`, score: 0, examples: [] };
      current.score += 4 * weight;
      current.examples.push(tweet.text);
      scores.set(key, current);
    }

    const words = tokenize(tweet.text);
    for (let index = 0; index < words.length - 1; index += 1) {
      const phrase = normalizeTopic(`${words[index]} ${words[index + 1]}`);
      if (!phrase || phrase.length < 8) continue;
      const current = scores.get(phrase) ?? { display: phrase, score: 0, examples: [] };
      current.score += weight;
      current.examples.push(tweet.text);
      scores.set(phrase, current);
    }
  }

  const maxScore = Math.max(...Array.from(scores.values(), (item) => item.score), 1);
  return Array.from(scores.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => ({
      name: item.display,
      relevanceScore: Math.min(1, item.score / maxScore),
      description: item.examples[0]?.slice(0, 240) || "Detected from connected X account activity.",
    }));
}

export async function syncXAccountTrends(userId: string) {
  const client = await getXClientForUser(userId);
  const user = await client.getAuthenticatedUser();
  const tweets = await client.getUserTweets(user.id, 30);
  const candidates = extractXTrendCandidates(tweets);

  if (!candidates.length) {
    return { trends: [], sourceTweets: tweets.length };
  }

  const existing = await prisma.trendItem.findMany({
    where: { userId, source: "x-account" },
    select: { name: true },
  });
  const existingNames = new Set(existing.map((trend) => trend.name.toLowerCase()));

  const created = [];
  for (const candidate of candidates) {
    if (existingNames.has(candidate.name.toLowerCase())) continue;
    const trend = await prisma.trendItem.create({
      data: {
        userId,
        name: candidate.name,
        source: "x-account",
        description: candidate.description,
        relevanceScore: candidate.relevanceScore,
        suggestedAngle: `Detected from @${user.username || user.id}'s recent X posts.`,
        recommendation: "NEEDS_EDIT",
      },
    });
    created.push(trend);
  }

  return { trends: created, sourceTweets: tweets.length };
}
