import { addDays, formatISO, startOfWeek } from "date-fns";
import type { AIProvider, BrandContext, RawInputContext, TrendContext } from "@/lib/ai/types";
import { characterCount } from "@/lib/utils";

export class MockAIProvider implements AIProvider {
  mode = "MOCK" as const;
  label = "Mock provider";

  async generatePost(input: RawInputContext, brand: BrandContext) {
    const seed = input.rawText || input.description || input.title;
    const pillar = input.contentPillar || brand.contentPillars[0] || "Creator strategy";
    const base = [
      `I used to think "${input.title}" needed a perfect launch.`,
      "",
      `Now I think the better move is simpler: explain the work, show the lesson, and invite the right people into the conversation.`,
      "",
      `What are you building this week?`,
    ].join("\n");

    const educational = [
      `A practical way to turn rough ideas into better posts:`,
      "",
      `1. Capture the messy note`,
      `2. Pull out the strongest lesson`,
      `3. Lead with tension`,
      `4. End with one useful question`,
      "",
      seed.slice(0, 120),
    ].join("\n");

    return {
      options: [base, educational, `${seed.slice(0, 180)}\n\nThe useful part is not the idea. It is the angle.`].map((body, index) => ({
        mainPostText: body,
        characterCount: characterCount(body),
        postType: index === 1 ? "educational" : "single",
        tone: brand.tone.toLowerCase(),
        suggestedAudience: brand.targetAudience || "Your core audience",
        suggestedScheduleTime: formatISO(addDays(new Date(), index + 1)),
        suggestedContentPillar: pillar,
        confidenceScore: 0.78 - index * 0.05,
        reasoningSummary:
          index === 0
            ? "This version leads with a personal reframe and ends with an engagement question."
            : "This version turns the raw material into a practical X-native teaching post.",
        hookVariations: [
          `I used to think ${input.title} was about output.`,
          `Most creators skip the most useful part of ${input.title}.`,
        ],
        captionVariations: ["A cleaner angle for the same idea.", "Useful, direct, and easy to reply to."],
        hashtagSuggestions: [],
        cta: null,
      })),
    };
  }

  async generateContentSeries(input: RawInputContext, brand: BrandContext, requestedCount?: number) {
    const seed = input.rawText || input.description || input.title;
    const automatic = Math.min(10, Math.max(1, Math.ceil(seed.length / 220)));
    const count = requestedCount || automatic;
    return {
      suggestedCount: count,
      posts: Array.from({ length: count }, (_, index) => {
        const start = Math.floor((seed.length / count) * index);
        const excerpt = seed.slice(start, start + 150).trim() || input.title;
        const body = `${index + 1}. ${excerpt}\n\nThe practical lesson: make the idea useful for ${brand.targetAudience || "your audience"}.`;
        return {
          title: `${input.title} — angle ${index + 1}`,
          body: body.slice(0, 280),
          reasoningSummary: "A distinct standalone angle extracted from the source.",
        };
      }),
    };
  }

  async splitContent(body: string, count: number, brand: BrandContext) {
    return this.generateContentSeries(
      { title: "Split content", description: "", rawText: body, sourceType: "TEXT", tags: [] },
      brand,
      count,
    );
  }

  async generateThread(input: RawInputContext, brand: BrandContext) {
    return {
      title: `Thread: ${input.title}`,
      posts: [
        `${input.title}: a short thread for ${brand.targetAudience || "builders"}.`,
        "The mistake is trying to polish the idea before you understand the angle.",
        "Start with the audience pain, then show the shift in thinking.",
        "End with a practical next step people can apply today.",
      ],
      tone: brand.tone.toLowerCase(),
      suggestedAudience: brand.targetAudience,
      suggestedScheduleTime: formatISO(addDays(new Date(), 2)),
      confidenceScore: 0.8,
      reasoningSummary: "This thread uses a clear problem-shift-action structure.",
    };
  }

  async rewriteDraft(body: string, instruction: string) {
    const rewritten = `${body}\n\n${instruction.includes("short") ? "Shorter version: " : ""}What would you add?`;
    return {
      body: rewritten,
      characterCount: characterCount(rewritten),
      reasoningSummary: "The rewrite keeps the core idea and adds a clearer engagement close.",
    };
  }

  async improveHook(body: string) {
    const rewritten = `Most people make this harder than it needs to be.\n\n${body}`;
    return {
      body: rewritten,
      characterCount: characterCount(rewritten),
      reasoningSummary: "This version opens with a sharper contrast before the original idea.",
    };
  }

  async summariseInput(input: RawInputContext) {
    return {
      summary: `Raw idea about ${input.title}: ${input.description || input.rawText.slice(0, 160)}`,
      contentIdeas: ["Personal lesson", "Practical how-to", "Community question"],
      suggestedPillar: input.contentPillar || "Education",
    };
  }

  async extractContentIdeas(input: RawInputContext, brand: BrandContext) {
    return {
      summary: `This input can support ${brand.tone.toLowerCase()} posts for ${brand.targetAudience || "your audience"}.`,
      contentIdeas: [
        `A single post about ${input.title}`,
        `A thread explaining the process behind ${input.title}`,
        `A question that invites replies from ${brand.targetAudience || "followers"}`,
      ],
      suggestedPillar: input.contentPillar || brand.contentPillars[0] || "Education",
    };
  }

  async generateContentCalendar(period: "week" | "month", brand: BrandContext) {
    const count = period === "week" ? 7 : 20;
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    const types = ["Educational post", "Personal story", "Trend commentary", "Thread", "Community question", "Behind the scenes", "Reflective post"];

    return {
      title: `${period === "week" ? "Weekly" : "Monthly"} content plan`,
      period,
      items: Array.from({ length: count }, (_, index) => ({
        title: types[index % types.length],
        description: `A ${brand.tone.toLowerCase()} ${types[index % types.length].toLowerCase()} for ${brand.targetAudience || "your audience"}.`,
        contentPillar: brand.contentPillars[index % Math.max(brand.contentPillars.length, 1)] || "Education",
        postType: index % 4 === 3 ? "thread" : "single",
        plannedFor: formatISO(addDays(start, index)),
      })),
    };
  }

  async generateTrendBasedPost(trend: TrendContext, brand: BrandContext) {
    const draftPost = `${trend.name} is only worth posting about if it connects to your audience.\n\nFor ${brand.brandName}, the useful angle is: what does this reveal about ${brand.mainNiche || "the work"}?\n\nChase relevance, not noise.`;
    return {
      trendName: trend.name,
      relevanceScore: 0.72,
      suggestedAngle: `Connect the trend to ${brand.mainNiche || "your core niche"} without forcing it.`,
      draftPost,
      riskWarning: trend.description.toLowerCase().includes("politic") ? "Potentially sensitive. Review manually." : "",
      recommendation: "NEEDS_EDIT" as const,
      reasoningSummary: "This avoids trend-chasing and frames the topic through brand relevance.",
    };
  }

  async scorePostQuality(body: string, brand: BrandContext) {
    const tooLong = characterCount(body) > 280;
    return {
      score: tooLong ? 6 : 8,
      summary: tooLong
        ? "The idea is useful, but it is over the single-post character target."
        : "The post is clear, on-brand, and easy to reply to.",
      suggestions: tooLong ? ["Shorten the setup", "Move detail into a thread"] : ["Consider adding one sharper concrete example"],
      risks: brand.thingsToAvoid && body.includes(brand.thingsToAvoid) ? ["May conflict with brand avoid list"] : [],
    };
  }

  async testConnection() {
    return { ok: true, message: "Mock provider is ready." };
  }
}
