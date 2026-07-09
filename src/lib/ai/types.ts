import type {
  CalendarPlan,
  ContentSeries,
  GeneratePostsResult,
  InputSummary,
  QualityScore,
  RewriteResult,
  ThreadResult,
  TrendPost,
} from "@/lib/ai/schemas";
import type { AIProviderMode } from "@/generated/prisma/enums";

export type BrandContext = {
  brandName: string;
  bio: string;
  targetAudience: string;
  mainNiche: string;
  secondaryNiches: string[];
  tone: string;
  contentPillars: string[];
  thingsToAvoid: string;
  preferredPostLength: string;
  emojiPreference: string;
  hashtagPreference: string;
  postingFrequency: string;
  approvalRequired: boolean;
  autoPostingEnabled: boolean;
};

export type RawInputContext = {
  title: string;
  description: string;
  rawText: string;
  sourceType: string;
  tags: string[];
  campaign?: string | null;
  contentPillar?: string | null;
  linkUrl?: string | null;
  mediaSummaries?: string[];
};

export type TrendContext = {
  name: string;
  description: string;
  source: string;
};

export interface AIProvider {
  mode: AIProviderMode;
  label: string;
  generatePost(input: RawInputContext, brand: BrandContext): Promise<GeneratePostsResult>;
  generateContentSeries(input: RawInputContext, brand: BrandContext, requestedCount?: number): Promise<ContentSeries>;
  splitContent(body: string, count: number, brand: BrandContext): Promise<ContentSeries>;
  generateThread(input: RawInputContext, brand: BrandContext): Promise<ThreadResult>;
  rewriteDraft(body: string, instruction: string, brand: BrandContext): Promise<RewriteResult>;
  improveHook(body: string, brand: BrandContext): Promise<RewriteResult>;
  summariseInput(input: RawInputContext, brand: BrandContext): Promise<InputSummary>;
  extractContentIdeas(input: RawInputContext, brand: BrandContext): Promise<InputSummary>;
  generateContentCalendar(period: "week" | "month", brand: BrandContext): Promise<CalendarPlan>;
  generateTrendBasedPost(trend: TrendContext, brand: BrandContext): Promise<TrendPost>;
  scorePostQuality(body: string, brand: BrandContext): Promise<QualityScore>;
  testConnection?(): Promise<{ ok: boolean; message: string }>;
}
