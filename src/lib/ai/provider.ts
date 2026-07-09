import "server-only";

import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/security/secrets";
import { MockAIProvider } from "@/lib/ai/mock-provider";
import { OpenAIProvider } from "@/lib/ai/openai-provider";
import { AnthropicProvider } from "@/lib/ai/anthropic-provider";
import { CodexOAuthProvider } from "@/lib/ai/codex-oauth-provider";
import type { AIProvider, BrandContext } from "@/lib/ai/types";

export async function getBrandContext(userId: string): Promise<BrandContext> {
  const profile = await prisma.brandProfile.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      brandName: "PostPilot Creator",
      targetAudience: "Creators and builders",
      mainNiche: "creator business",
      contentPillars: ["Education", "Story", "Community"],
    },
  });

  return {
    brandName: profile.brandName,
    bio: profile.bio,
    targetAudience: profile.targetAudience,
    mainNiche: profile.mainNiche,
    secondaryNiches: profile.secondaryNiches,
    tone: profile.tone,
    contentPillars: profile.contentPillars,
    thingsToAvoid: profile.thingsToAvoid,
    preferredPostLength: profile.preferredPostLength,
    emojiPreference: profile.emojiPreference,
    hashtagPreference: profile.hashtagPreference,
    postingFrequency: profile.postingFrequency,
    approvalRequired: profile.approvalRequired,
    autoPostingEnabled: profile.autoPostingEnabled,
  };
}

export async function resolveAIProvider(userId: string): Promise<AIProvider> {
  if (process.env.AI_PROVIDER === "mock") return new MockAIProvider();

  const config = await prisma.aIProviderConfig.findFirst({
    where: { userId, isDefault: true },
    orderBy: { updatedAt: "desc" },
  });

  if (config?.providerMode === "OPENAI_API_KEY") {
    const key = decryptSecret(config.encryptedApiKey) || process.env.OPENAI_API_KEY;
    if (key) return new OpenAIProvider(key, config.model || undefined);
  }

  if (config?.providerMode === "ANTHROPIC_API_KEY") {
    const key = decryptSecret(config.encryptedApiKey) || process.env.ANTHROPIC_API_KEY;
    if (key) return new AnthropicProvider(key, config.model || undefined);
  }

  if (config?.providerMode === "OPENAI_CODEX_OAUTH") {
    return new CodexOAuthProvider();
  }

  if (process.env.OPENAI_API_KEY) return new OpenAIProvider(process.env.OPENAI_API_KEY);
  if (process.env.ANTHROPIC_API_KEY) return new AnthropicProvider(process.env.ANTHROPIC_API_KEY);

  return new MockAIProvider();
}
