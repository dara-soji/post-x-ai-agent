import { describe, expect, it } from "vitest";
import {
  calendarPlanJsonSchema,
  contentSeriesJsonSchema,
  generatedPostsJsonSchema,
  inputSummaryJsonSchema,
  qualityScoreJsonSchema,
  rewriteJsonSchema,
  threadJsonSchema,
  trendPostJsonSchema,
} from "../src/lib/ai/json-schema";
import {
  generatePostsResultSchema,
  inputSummarySchema,
  rewriteResultSchema,
  trendPostSchema,
} from "../src/lib/ai/schemas";

type JsonSchemaObject = {
  properties: Record<string, unknown>;
  required: string[];
};

function expectRequiredProperties(schema: JsonSchemaObject) {
  expect([...schema.required].sort()).toEqual(Object.keys(schema.properties).sort());
}

describe("OpenAI JSON schemas", () => {
  it("requires every object property for strict structured outputs", () => {
    expectRequiredProperties(generatedPostsJsonSchema);
    expectRequiredProperties(contentSeriesJsonSchema);
    expectRequiredProperties(contentSeriesJsonSchema.properties.posts.items);
    expectRequiredProperties(generatedPostsJsonSchema.properties.options.items);
    expectRequiredProperties(threadJsonSchema);
    expectRequiredProperties(rewriteJsonSchema);
    expectRequiredProperties(inputSummaryJsonSchema);
    expectRequiredProperties(calendarPlanJsonSchema);
    expectRequiredProperties(calendarPlanJsonSchema.properties.items.items);
    expectRequiredProperties(trendPostJsonSchema);
    expectRequiredProperties(qualityScoreJsonSchema);
  });

  it("parses nullable CTA values returned by strict post option schema", () => {
    const parsed = generatePostsResultSchema.parse({
      options: [
        {
          mainPostText: "A clear post",
          characterCount: 12,
          postType: "single",
          tone: "warm",
          suggestedAudience: "Creators",
          suggestedScheduleTime: "",
          suggestedContentPillar: "Education",
          confidenceScore: 0.8,
          reasoningSummary: "Fits the brief.",
          hookVariations: [],
          captionVariations: [],
          hashtagSuggestions: [],
          cta: null,
        },
      ],
    });

    expect(parsed.options[0].cta).toBeNull();
  });

  it("parses nullable optional values returned by strict schemas", () => {
    expect(inputSummarySchema.parse({
      summary: "Useful raw material.",
      contentIdeas: [],
      suggestedPillar: null,
    }).suggestedPillar).toBeNull();

    expect(trendPostSchema.parse({
      trendName: "A trend",
      relevanceScore: 0.7,
      suggestedAngle: "Make it useful.",
      draftPost: "A short draft.",
      riskWarning: null,
      recommendation: "NEEDS_EDIT",
      reasoningSummary: "Needs a human pass.",
    }).riskWarning).toBeNull();

    expect(rewriteResultSchema.parse({
      body: "Shorter post.",
      characterCount: 13,
      reasoningSummary: "Tightened the draft.",
    }).body).toBe("Shorter post.");
  });

  it("normalizes trend recommendation aliases and percentage scores", () => {
    const parsed = trendPostSchema.parse({
      trendName: "A trend",
      relevanceScore: 85,
      suggestedAngle: "Make it useful.",
      draftPost: "A short draft.",
      riskWarning: null,
      recommendation: "NEEDS_REVIEW",
      reasoningSummary: "Needs a human pass.",
    });

    expect(parsed.relevanceScore).toBe(0.85);
    expect(parsed.recommendation).toBe("NEEDS_EDIT");
  });
});
