import { z } from "zod";

export const contentInputSchema = z.object({
  title: z.string().min(1).max(140),
  description: z.string().max(2000).default(""),
  rawText: z.string().max(20000).default(""),
  sourceType: z
    .enum(["TEXT", "LONG_NOTE", "IMAGE", "VIDEO", "LINK", "AUDIO", "SCREENSHOT", "RAW_CAPTION", "TOPIC"])
    .default("TEXT"),
  linkUrl: z.string().url().optional().or(z.literal("")),
  tags: z.array(z.string()).default([]),
  campaignId: z.string().optional().nullable().or(z.literal("")),
  contentPillar: z.string().optional().or(z.literal("")),
});

export const draftUpdateSchema = z.object({
  body: z.string().min(1).max(25000),
  status: z
    .enum(["RAW_INPUT", "AI_GENERATED", "NEEDS_REVIEW", "EDITED", "APPROVED", "SCHEDULED", "POSTED", "FAILED", "CANCELLED"])
    .optional(),
});

export const generateSchema = z.object({
  contentInputId: z.string().min(1),
  requestedPostCount: z.number().int().min(1).max(10).optional(),
});

export const compositionBlockSchema = z.object({
  body: z.string().min(1).max(25000),
});

export const compositionTransformSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reorder"), blockIds: z.array(z.string().min(1)).min(1) }),
  z.object({
    action: z.literal("split"),
    blockId: z.string().min(1),
    mode: z.enum(["cursor", "ai"]),
    offset: z.number().int().positive().optional(),
    count: z.number().int().min(2).max(20).optional(),
  }),
  z.object({ action: z.literal("merge"), blockIds: z.array(z.string().min(1)).min(2) }),
  z.object({ action: z.literal("polish"), blockId: z.string().min(1) }),
]);

export const compositionSaveSchema = z.object({
  mode: z.enum(["posts", "thread"]),
  blockIds: z.array(z.string().min(1)).min(1),
});

export const threadPartsSchema = z.object({
  parts: z.array(z.string().min(1).max(25000)).min(2).max(100),
});

export const rewriteSchema = z.object({
  draftPostId: z.string().min(1),
  instruction: z.string().min(1).max(500).default("Make this stronger and more conversational."),
});

export const scoreSchema = z.object({
  draftPostId: z.string().min(1),
});

export const scheduleSchema = z.object({
  draftPostId: z.string().min(1),
  scheduledAt: z.string().datetime(),
  timezone: z.string().min(1).default("UTC"),
});

export const publishFlowSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("post_now") }),
  z.object({
    action: z.literal("schedule_once"),
    scheduledAt: z.string().datetime(),
    timezone: z.string().min(1).default("UTC"),
  }),
  z.object({
    action: z.literal("campaign_slot"),
    campaignId: z.string().min(1),
    slotId: z.string().min(1).optional(),
    date: z.string().date().optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  }).refine((value) => value.slotId || (value.date && value.time), {
    message: "Choose an empty slot or enter a date and time for a new campaign slot.",
  }),
]);

const campaignFields = {
  name: z.string().trim().min(1).max(120),
  purpose: z.string().trim().min(1).max(2000),
  startsOn: z.string().date(),
  endsOn: z.string().date(),
  postsPerWeek: z.number().int().min(1).max(21),
  postingDays: z.array(z.number().int().min(1).max(7)).min(1).max(7),
  defaultPostTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timezone: z.string().trim().min(1).max(100),
};

export const campaignSchema = z
  .object(campaignFields)
  .superRefine((value, context) => {
    if (value.endsOn < value.startsOn) {
      context.addIssue({
        code: "custom",
        path: ["endsOn"],
        message: "End date must be on or after the start date.",
      });
    }
    if (new Set(value.postingDays).size !== value.postingDays.length) {
      context.addIssue({ code: "custom", path: ["postingDays"], message: "Posting days must be unique." });
    }
    if (value.postingDays.length > value.postsPerWeek) {
      context.addIssue({
        code: "custom",
        path: ["postingDays"],
        message: "Posting days cannot exceed posts per week.",
      });
    }
    try {
      new Intl.DateTimeFormat("en", { timeZone: value.timezone }).format();
    } catch {
      context.addIssue({ code: "custom", path: ["timezone"], message: "Choose a valid IANA timezone." });
    }
  });

export const campaignUpdateSchema = z
  .object(campaignFields)
  .partial();

export const campaignMoveSchema = z.object({
  draftPostId: z.string().min(1),
  sourceSlotId: z.string().min(1).nullable().optional(),
  targetSlotId: z.string().min(1).nullable().optional(),
});

const campaignSlotFields = {
  date: z.string().date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
};

export const campaignSlotCreateSchema = z.object(campaignSlotFields);

export const campaignSlotUpdateSchema = z
  .object({
    date: campaignSlotFields.date.optional(),
    time: campaignSlotFields.time.optional(),
  })
  .refine((value) => value.date || value.time, { message: "A date or time is required." });

export const scheduledMoveSchema = z.object({
  scheduledAt: z.string().datetime(),
});

export const trendSchema = z.object({
  name: z.string().min(1).max(160),
  source: z.string().default("manual"),
  description: z.string().max(4000).default(""),
});

export const providerConfigSchema = z.object({
  providerMode: z.enum(["MOCK", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "OPENAI_CODEX_OAUTH"]),
  apiKey: z.string().optional(),
  model: z.string().optional(),
  isDefault: z.boolean().default(true),
  test: z.boolean().default(false),
});

export const brandProfileSchema = z.object({
  brandName: z.string().min(1).max(120),
  bio: z.string().max(2000).default(""),
  targetAudience: z.string().max(500).default(""),
  mainNiche: z.string().max(120).default(""),
  secondaryNiches: z.array(z.string()).default([]),
  tone: z.enum([
    "PROFESSIONAL",
    "WARM",
    "BOLD",
    "FUNNY",
    "EDUCATIONAL",
    "INSPIRATIONAL",
    "DIRECT",
    "STORY_DRIVEN",
    "THOUGHT_LEADER",
    "FAITH_BASED",
  ]),
  contentPillars: z.array(z.string()).default([]),
  thingsToAvoid: z.string().max(2000).default(""),
  preferredPostLength: z.string().default("medium"),
  emojiPreference: z.string().default("sparingly"),
  hashtagPreference: z.string().default("sparingly"),
  postingFrequency: z.string().default("5 posts per week"),
  autoPostingEnabled: z.boolean().default(false),
  approvalRequired: z.boolean().default(true),
});
