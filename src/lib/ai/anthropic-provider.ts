import Anthropic from "@anthropic-ai/sdk";
import type { AIProvider, BrandContext, RawInputContext, TrendContext } from "@/lib/ai/types";
import {
  calendarPlanSchema,
  contentSeriesSchema,
  generatePostsResultSchema,
  inputSummarySchema,
  qualityScoreSchema,
  rewriteResultSchema,
  threadResultSchema,
  trendPostSchema,
} from "@/lib/ai/schemas";
import { brandSystemPrompt, jsonOnlyInstruction, rawInputPrompt, trendPrompt } from "@/lib/ai/prompts";
import { characterCount } from "@/lib/utils";

export class AnthropicProvider implements AIProvider {
  mode = "ANTHROPIC_API_KEY" as const;
  label = "Claude API";
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model = process.env.ANTHROPIC_MODEL || "claude-opus-4-8") {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  private async json<T>(prompt: string, schema: { parse(value: unknown): T }) {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 3000,
      system: "Return valid JSON only. Do not include markdown fences.",
      messages: [{ role: "user", content: prompt }],
    });
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");
    return schema.parse(JSON.parse(text));
  }

  async generatePost(input: RawInputContext, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nGenerate 3 X-ready post options from this input.\n\n${rawInputPrompt(input)}`,
      generatePostsResultSchema,
    );
  }

  async generateContentSeries(input: RawInputContext, brand: BrandContext, requestedCount?: number) {
    const count = requestedCount
      ? `Create exactly ${requestedCount} posts.`
      : "Choose between 1 and 10 posts based on the number of genuinely distinct ideas.";
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nExtract distinct standalone X posts from this input. Each must make sense independently and stay within 280 characters. ${count}\n\n${rawInputPrompt(input)}`,
      contentSeriesSchema,
    );
  }

  async splitContent(body: string, count: number, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nRedistribute this source into exactly ${count} distinct standalone X posts, each within 280 characters.\n\n${body}`,
      contentSeriesSchema,
    );
  }

  async generateThread(input: RawInputContext, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nCreate a concise X thread from this input.\n\n${rawInputPrompt(input)}`,
      threadResultSchema,
    );
  }

  async rewriteDraft(body: string, instruction: string, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nRewrite this draft. Instruction: ${instruction}\n\nDraft (${characterCount(body)} chars):\n${body}`,
      rewriteResultSchema,
    );
  }

  async improveHook(body: string, brand: BrandContext) {
    return this.rewriteDraft(body, "Improve the hook and keep the post X-native.", brand);
  }

  async summariseInput(input: RawInputContext, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nSummarise and extract content ideas from this input.\n\n${rawInputPrompt(input)}`,
      inputSummarySchema,
    );
  }

  async extractContentIdeas(input: RawInputContext, brand: BrandContext) {
    return this.summariseInput(input, brand);
  }

  async generateContentCalendar(period: "week" | "month", brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nGenerate a realistic ${period} content plan. Preserve variety and do not overwrite existing scheduled posts.`,
      calendarPlanSchema,
    );
  }

  async generateTrendBasedPost(trend: TrendContext, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nGenerate a trend-based X post recommendation.\n\n${trendPrompt(trend)}`,
      trendPostSchema,
    );
  }

  async scorePostQuality(body: string, brand: BrandContext) {
    return this.json(
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nScore this X post from 1 to 10 for clarity, hook, specificity, brand fit, risk, and audience relevance.\n\nPost:\n${body}`,
      qualityScoreSchema,
    );
  }

  async testConnection() {
    await this.client.messages.create({
      model: this.model,
      max_tokens: 8,
      messages: [{ role: "user", content: "Reply with ok." }],
    });
    return { ok: true, message: "Claude connection succeeded." };
  }
}
