import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { providerConfigSchema } from "@/lib/validation/api";
import { encryptSecret } from "@/lib/security/secrets";
import { MockAIProvider } from "@/lib/ai/mock-provider";
import { OpenAIProvider } from "@/lib/ai/openai-provider";
import { AnthropicProvider } from "@/lib/ai/anthropic-provider";
import { CodexOAuthProvider } from "@/lib/ai/codex-oauth-provider";

export async function GET() {
  return withApiUser(async (user) => ({
    providers: await prisma.aIProviderConfig.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        providerMode: true,
        label: true,
        model: true,
        isDefault: true,
        status: true,
        lastTestedAt: true,
        lastError: true,
        encryptedApiKey: true,
      },
      orderBy: { updatedAt: "desc" },
    }).then((providers) => providers.map((provider) => ({
      ...provider,
      hasSecret: Boolean(provider.encryptedApiKey),
      encryptedApiKey: undefined,
    }))),
  }));
}

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = providerConfigSchema.parse(await request.json());
    let status = body.providerMode === "OPENAI_CODEX_OAUTH" ? "experimental" : "configured";
    let lastError: string | null = null;

    if (body.test) {
      try {
        const provider =
          body.providerMode === "MOCK"
            ? new MockAIProvider()
            : body.providerMode === "OPENAI_API_KEY" && body.apiKey
              ? new OpenAIProvider(body.apiKey, body.model)
              : body.providerMode === "ANTHROPIC_API_KEY" && body.apiKey
                ? new AnthropicProvider(body.apiKey, body.model)
                : new CodexOAuthProvider();
        const result = await provider.testConnection?.();
        status = result?.ok ? "connected" : "unavailable";
        lastError = result?.ok ? null : result?.message || null;
      } catch (error) {
        status = "failed";
        lastError = error instanceof Error ? error.message : "Connection failed";
      }
    }

    if (body.isDefault) {
      await prisma.aIProviderConfig.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const provider = await prisma.aIProviderConfig.upsert({
      where: { userId_providerMode: { userId: user.id, providerMode: body.providerMode } },
      update: {
        label: providerLabel(body.providerMode),
        encryptedApiKey: body.apiKey ? encryptSecret(body.apiKey) : undefined,
        model: body.model || null,
        isDefault: body.isDefault,
        status,
        lastTestedAt: body.test ? new Date() : undefined,
        lastError,
      },
      create: {
        userId: user.id,
        providerMode: body.providerMode,
        label: providerLabel(body.providerMode),
        encryptedApiKey: body.apiKey ? encryptSecret(body.apiKey) : null,
        model: body.model || null,
        isDefault: body.isDefault,
        status,
        lastTestedAt: body.test ? new Date() : undefined,
        lastError,
      },
    });

    return { provider: { ...provider, encryptedApiKey: undefined, hasSecret: Boolean(provider.encryptedApiKey) } };
  });
}

function providerLabel(mode: string) {
  if (mode === "OPENAI_API_KEY") return "OpenAI API Key";
  if (mode === "ANTHROPIC_API_KEY") return "Claude API Key";
  if (mode === "OPENAI_CODEX_OAUTH") return "Codex / ChatGPT OAuth";
  return "Mock provider";
}
