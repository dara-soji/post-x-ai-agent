import { describe, expect, it } from "vitest";
import { MockAIProvider } from "../src/lib/ai/mock-provider";
import { brandSystemPrompt } from "../src/lib/ai/prompts";
import { qualityScoreSchema } from "../src/lib/ai/schemas";
import type { BrandContext, RawInputContext } from "../src/lib/ai/types";

const brand: BrandContext = {
  brandName: "PostPilot X",
  bio: "A creator building in public.",
  targetAudience: "Founders and creators",
  mainNiche: "creator business",
  secondaryNiches: ["tech"],
  tone: "WARM",
  contentPillars: ["Education", "Story"],
  thingsToAvoid: "Hype without substance",
  preferredPostLength: "medium",
  emojiPreference: "sparingly",
  hashtagPreference: "sparingly",
  postingFrequency: "5 posts per week",
  approvalRequired: true,
  autoPostingEnabled: false,
};

const input: RawInputContext = {
  title: "Launch notes",
  description: "A rough idea about launching a product.",
  rawText: "I learned that clear positioning matters more than clever copy.",
  sourceType: "TEXT",
  tags: ["launch"],
};

describe("AI provider contracts", () => {
  it("mock provider returns schema-shaped post options", async () => {
    const provider = new MockAIProvider();
    const result = await provider.generatePost(input, brand);

    expect(result.options.length).toBeGreaterThan(1);
    expect(result.options[0].mainPostText).toContain("Launch notes");
    expect(result.options[0].confidenceScore).toBeGreaterThan(0);
  });

  it("generates a variable standalone content series and honours an override", async () => {
    const provider = new MockAIProvider();
    const automatic = await provider.generateContentSeries(input, brand);
    const requested = await provider.generateContentSeries(input, brand, 5);

    expect(automatic.posts.length).toBeGreaterThanOrEqual(1);
    expect(requested.posts).toHaveLength(5);
    expect(requested.posts.every((post) => post.body.length <= 280)).toBe(true);
  });

  it("splits content into the requested number of standalone posts", async () => {
    const provider = new MockAIProvider();
    const result = await provider.splitContent(input.rawText, 4, brand);
    expect(result.posts).toHaveLength(4);
  });

  it("brand prompt contains safety and brand context without hidden reasoning exposure", () => {
    const prompt = brandSystemPrompt(brand);
    expect(prompt).toContain("PostPilot X");
    expect(prompt).toContain("Do not expose hidden chain-of-thought");
    expect(prompt).toContain("Hype without substance");
  });

  it("parses quality score payloads", () => {
    const parsed = qualityScoreSchema.parse({
      score: 8,
      summary: "Clear and on brand.",
      suggestions: ["Tighten the CTA."],
      risks: [],
    });
    expect(parsed.score).toBe(8);
  });
});
