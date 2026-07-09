import OpenAI from "openai";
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
import {
  calendarPlanJsonSchema,
  contentSeriesJsonSchema,
  generatedPostsJsonSchema,
  inputSummaryJsonSchema,
  qualityScoreJsonSchema,
  rewriteJsonSchema,
  threadJsonSchema,
  trendPostJsonSchema,
} from "@/lib/ai/json-schema";
import { characterCount } from "@/lib/utils";

export class OpenAIProvider implements AIProvider {
  mode = "OPENAI_API_KEY" as const;
  label = "OpenAI API";
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model = process.env.OPENAI_MODEL || "gpt-5.5") {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  private async json<T>(schemaName: string, prompt: string, schema: { parse(value: unknown): T }, jsonSchema: object) {
    const response = await this.client.responses.create({
      model: this.model,
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: schemaName,
          strict: true,
          schema: jsonSchema,
        },
      },
    } as never);

    return schema.parse(JSON.parse(response.output_text));
  }

  async generatePost(input: RawInputContext, brand: BrandContext) {
    return this.json(
      "post_options",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nGenerate 3 X-ready post options from this input.\n\n${rawInputPrompt(input)}`,
      generatePostsResultSchema,
      generatedPostsJsonSchema,
    );
  }

  async generateContentSeries(input: RawInputContext, brand: BrandContext, requestedCount?: number) {
    const count = requestedCount
      ? `Create exactly ${requestedCount} posts.`
      : "Choose between 1 and 10 posts based on how many distinct useful ideas the source genuinely supports.";
    return this.json(
      "content_series",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nExtract distinct standalone X posts from this input. Each post must make sense independently and stay within 280 characters. Do not return wording variations of the same idea. ${count}\n\n${rawInputPrompt(input)}`,
      contentSeriesSchema,
      contentSeriesJsonSchema,
    );
  }

  async splitContent(body: string, count: number, brand: BrandContext) {
    return this.json(
      "content_split",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nRedistribute the source into exactly ${count} distinct standalone X posts. Preserve the meaning and keep every post within 280 characters.\n\nSource:\n${body}`,
      contentSeriesSchema,
      contentSeriesJsonSchema,
    );
  }

  async generateThread(input: RawInputContext, brand: BrandContext) {
    return this.json(
      "thread",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nCreate a concise X thread from this input.\n\n${rawInputPrompt(input)}`,
      threadResultSchema,
      threadJsonSchema,
    );
  }

  async rewriteDraft(body: string, instruction: string, brand: BrandContext) {
    return this.json(
      "rewrite",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nRewrite this draft. Instruction: ${instruction}\n\nDraft:\n${body}`,
      rewriteResultSchema,
      rewriteJsonSchema,
    );
  }

  async improveHook(body: string, brand: BrandContext) {
    return this.rewriteDraft(body, "Improve the hook and keep the post X-native.", brand);
  }

  async summariseInput(input: RawInputContext, brand: BrandContext) {
    return this.json(
      "input_summary",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nSummarise and extract content ideas from this input.\n\n${rawInputPrompt(input)}`,
      inputSummarySchema,
      inputSummaryJsonSchema,
    );
  }

  async extractContentIdeas(input: RawInputContext, brand: BrandContext) {
    return this.summariseInput(input, brand);
  }

  async generateContentCalendar(period: "week" | "month", brand: BrandContext) {
    return this.json(
      "content_calendar",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nGenerate a realistic ${period} content plan. Preserve variety and do not assume existing scheduled posts can be overwritten.`,
      calendarPlanSchema,
      calendarPlanJsonSchema,
    );
  }

  async generateTrendBasedPost(trend: TrendContext, brand: BrandContext) {
    return this.json(
      "trend_post",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nGenerate a trend-based X post recommendation.\n\n${trendPrompt(trend)}`,
      trendPostSchema,
      trendPostJsonSchema,
    );
  }

  async scorePostQuality(body: string, brand: BrandContext) {
    const result = await this.json(
      "quality_score",
      `${brandSystemPrompt(brand)}\n\n${jsonOnlyInstruction}\nScore this X post from 1 to 10 for clarity, hook, specificity, brand fit, risk, and audience relevance.\n\nPost (${characterCount(body)} chars):\n${body}`,
      qualityScoreSchema,
      qualityScoreJsonSchema,
    );
    return result;
  }

  async testConnection() {
    const response = await this.client.responses.create({
      model: this.model,
      input: "Reply with the word ok.",
      max_output_tokens: 8,
    });
    return { ok: response.output_text.toLowerCase().includes("ok"), message: "OpenAI connection succeeded." };
  }
}
