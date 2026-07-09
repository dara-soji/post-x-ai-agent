import { z } from "zod";

const percentageScoreSchema = z.preprocess((value) => {
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed > 1 && parsed <= 100 ? parsed / 100 : parsed;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value > 1 && value <= 100 ? value / 100 : value;
  }

  return value;
}, z.number().min(0).max(1));

export const trendRecommendationSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;

  const normalized = value.trim().toUpperCase().replaceAll(/[\s-]+/g, "_");
  const aliases: Record<string, "POST" | "DO_NOT_POST" | "NEEDS_EDIT"> = {
    APPROVE: "POST",
    OK_TO_POST: "POST",
    POST_NOW: "POST",
    READY_TO_POST: "POST",
    DONT_POST: "DO_NOT_POST",
    "DON'T_POST": "DO_NOT_POST",
    NO_POST: "DO_NOT_POST",
    SKIP: "DO_NOT_POST",
    EDIT: "NEEDS_EDIT",
    NEEDS_REVIEW: "NEEDS_EDIT",
    NEEDS_REVISION: "NEEDS_EDIT",
    REVIEW: "NEEDS_EDIT",
  };

  return aliases[normalized] ?? normalized;
}, z.enum(["POST", "DO_NOT_POST", "NEEDS_EDIT"]));

export const postOptionSchema = z.object({
  mainPostText: z.string().min(1),
  characterCount: z.number().int().nonnegative(),
  postType: z.string().default("single"),
  tone: z.string().default("warm"),
  suggestedAudience: z.string().default(""),
  suggestedScheduleTime: z.string().default(""),
  suggestedContentPillar: z.string().default(""),
  confidenceScore: z.number().min(0).max(1),
  reasoningSummary: z.string().default(""),
  hookVariations: z.array(z.string()).default([]),
  captionVariations: z.array(z.string()).default([]),
  hashtagSuggestions: z.array(z.string()).default([]),
  cta: z.string().nullable().default(null),
});

export const generatePostsResultSchema = z.object({
  options: z.array(postOptionSchema).min(1),
});

export const contentSeriesPostSchema = z.object({
  title: z.string().default(""),
  body: z.string().min(1),
  reasoningSummary: z.string().default(""),
});

export const contentSeriesSchema = z.object({
  suggestedCount: z.number().int().min(1).max(20),
  posts: z.array(contentSeriesPostSchema).min(1).max(20),
});

export const threadResultSchema = z.object({
  title: z.string(),
  posts: z.array(z.string()).min(2),
  tone: z.string().default("educational"),
  suggestedAudience: z.string().default(""),
  suggestedScheduleTime: z.string().default(""),
  confidenceScore: z.number().min(0).max(1),
  reasoningSummary: z.string(),
});

export const rewriteResultSchema = z.object({
  body: z.string().min(1),
  characterCount: z.number().int().nonnegative(),
  reasoningSummary: z.string(),
});

export const inputSummarySchema = z.object({
  summary: z.string(),
  contentIdeas: z.array(z.string()).default([]),
  suggestedPillar: z.string().nullable().default(null),
});

export const planItemSchema = z.object({
  title: z.string(),
  description: z.string(),
  contentPillar: z.string(),
  postType: z.string(),
  plannedFor: z.string(),
});

export const calendarPlanSchema = z.object({
  title: z.string(),
  period: z.enum(["week", "month"]),
  items: z.array(planItemSchema).min(1),
});

export const trendPostSchema = z.object({
  trendName: z.string().min(1),
  relevanceScore: percentageScoreSchema,
  suggestedAngle: z.string().default(""),
  draftPost: z.string().min(1),
  riskWarning: z.string().nullable().default(null),
  recommendation: trendRecommendationSchema,
  reasoningSummary: z.string().default(""),
});

export const qualityScoreSchema = z.object({
  score: z.number().int().min(1).max(10),
  summary: z.string(),
  suggestions: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
});

export type GeneratePostsResult = z.infer<typeof generatePostsResultSchema>;
export type ContentSeries = z.infer<typeof contentSeriesSchema>;
export type ThreadResult = z.infer<typeof threadResultSchema>;
export type RewriteResult = z.infer<typeof rewriteResultSchema>;
export type InputSummary = z.infer<typeof inputSummarySchema>;
export type CalendarPlan = z.infer<typeof calendarPlanSchema>;
export type TrendPost = z.infer<typeof trendPostSchema>;
export type QualityScore = z.infer<typeof qualityScoreSchema>;
