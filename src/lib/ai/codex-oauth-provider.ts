import type { AIProvider } from "@/lib/ai/types";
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

export class CodexOAuthProvider implements AIProvider {
  mode = "OPENAI_CODEX_OAUTH" as const;
  label = "Codex / ChatGPT OAuth (experimental)";

  private unavailable<T>(): Promise<T> {
    return Promise.reject(
      new Error(
        "Codex OAuth runtime generation is not enabled. Official Codex auth is supported for Codex surfaces, but this app does not use private ChatGPT endpoints or scraped tokens.",
      ),
    );
  }

  generatePost() {
    return this.unavailable<GeneratePostsResult>();
  }
  generateContentSeries() {
    return this.unavailable<ContentSeries>();
  }
  splitContent() {
    return this.unavailable<ContentSeries>();
  }
  generateThread() {
    return this.unavailable<ThreadResult>();
  }
  rewriteDraft() {
    return this.unavailable<RewriteResult>();
  }
  improveHook() {
    return this.unavailable<RewriteResult>();
  }
  summariseInput() {
    return this.unavailable<InputSummary>();
  }
  extractContentIdeas() {
    return this.unavailable<InputSummary>();
  }
  generateContentCalendar() {
    return this.unavailable<CalendarPlan>();
  }
  generateTrendBasedPost() {
    return this.unavailable<TrendPost>();
  }
  scorePostQuality() {
    return this.unavailable<QualityScore>();
  }

  async testConnection() {
    return {
      ok: false,
      message: "Experimental shell only. Use OpenAI API key, Claude API key, or mock mode.",
    };
  }
}
