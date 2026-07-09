export const generatedPostsJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["options"],
  properties: {
    options: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "mainPostText",
          "characterCount",
          "postType",
          "tone",
          "suggestedAudience",
          "suggestedScheduleTime",
          "suggestedContentPillar",
          "confidenceScore",
          "reasoningSummary",
          "hookVariations",
          "captionVariations",
          "hashtagSuggestions",
          "cta",
        ],
        properties: {
          mainPostText: { type: "string" },
          characterCount: { type: "integer" },
          postType: { type: "string" },
          tone: { type: "string" },
          suggestedAudience: { type: "string" },
          suggestedScheduleTime: { type: "string" },
          suggestedContentPillar: { type: "string" },
          confidenceScore: { type: "number" },
          reasoningSummary: { type: "string" },
          hookVariations: { type: "array", items: { type: "string" } },
          captionVariations: { type: "array", items: { type: "string" } },
          hashtagSuggestions: { type: "array", items: { type: "string" } },
          cta: { type: ["string", "null"] },
        },
      },
    },
  },
};

export const contentSeriesJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["suggestedCount", "posts"],
  properties: {
    suggestedCount: { type: "integer" },
    posts: {
      type: "array",
      minItems: 1,
      maxItems: 20,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "body", "reasoningSummary"],
        properties: {
          title: { type: "string" },
          body: { type: "string" },
          reasoningSummary: { type: "string" },
        },
      },
    },
  },
};

export const threadJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "posts",
    "tone",
    "suggestedAudience",
    "suggestedScheduleTime",
    "confidenceScore",
    "reasoningSummary",
  ],
  properties: {
    title: { type: "string" },
    posts: { type: "array", minItems: 2, items: { type: "string" } },
    tone: { type: "string" },
    suggestedAudience: { type: "string" },
    suggestedScheduleTime: { type: "string" },
    confidenceScore: { type: "number" },
    reasoningSummary: { type: "string" },
  },
};

export const rewriteJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["body", "characterCount", "reasoningSummary"],
  properties: {
    body: { type: "string" },
    characterCount: { type: "integer" },
    reasoningSummary: { type: "string" },
  },
};

export const inputSummaryJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "contentIdeas", "suggestedPillar"],
  properties: {
    summary: { type: "string" },
    contentIdeas: { type: "array", items: { type: "string" } },
    suggestedPillar: { type: ["string", "null"] },
  },
};

export const calendarPlanJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "period", "items"],
  properties: {
    title: { type: "string" },
    period: { type: "string", enum: ["week", "month"] },
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "description", "contentPillar", "postType", "plannedFor"],
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          contentPillar: { type: "string" },
          postType: { type: "string" },
          plannedFor: { type: "string" },
        },
      },
    },
  },
};

export const trendPostJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "trendName",
    "relevanceScore",
    "suggestedAngle",
    "draftPost",
    "riskWarning",
    "recommendation",
    "reasoningSummary",
  ],
  properties: {
    trendName: { type: "string" },
    relevanceScore: { type: "number" },
    suggestedAngle: { type: "string" },
    draftPost: { type: "string" },
    riskWarning: { type: ["string", "null"] },
    recommendation: { type: "string", enum: ["POST", "DO_NOT_POST", "NEEDS_EDIT"] },
    reasoningSummary: { type: "string" },
  },
};

export const qualityScoreJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["score", "summary", "suggestions", "risks"],
  properties: {
    score: { type: "integer" },
    summary: { type: "string" },
    suggestions: { type: "array", items: { type: "string" } },
    risks: { type: "array", items: { type: "string" } },
  },
};
