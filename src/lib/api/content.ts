import "server-only";

import { prisma } from "@/lib/db";
import { getBrandContext, resolveAIProvider } from "@/lib/ai/provider";
import type { RawInputContext } from "@/lib/ai/types";
import { characterCount } from "@/lib/utils";
import { redactSecrets } from "@/lib/security/secrets";

export function parseOptionalDate(value: string | null | undefined) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function toRawInputContext(contentInputId: string, userId: string): Promise<RawInputContext> {
  const input = await prisma.contentInput.findFirstOrThrow({
    where: { id: contentInputId, userId },
    include: { mediaAssets: true, campaign: true },
  });

  return {
    title: input.title,
    description: input.description,
    rawText: input.rawText,
    sourceType: input.sourceType,
    tags: input.tags,
    campaign: input.campaign ? `${input.campaign.name}: ${input.campaign.purpose}` : null,
    contentPillar: input.contentPillar,
    linkUrl: input.linkUrl,
    mediaSummaries: input.mediaAssets.map((asset) => asset.analysisSummary || `${asset.fileName} (${asset.mimeType})`),
  };
}

export async function generateDraftsFromInput(userId: string, contentInputId: string) {
  const brand = await getBrandContext(userId);
  const provider = await resolveAIProvider(userId);
  const input = await toRawInputContext(contentInputId, userId);
  const source = await prisma.contentInput.findUniqueOrThrow({ where: { id: contentInputId } });

  const run = await prisma.agentRun.create({
    data: {
      userId,
      contentInputId,
      providerMode: provider.mode,
      action: "generatePost",
      input: input as never,
    },
  });

  try {
    const result = await provider.generatePost(input, brand);
    const drafts = await Promise.all(
      result.options.map((option) =>
        prisma.draftPost.create({
          data: {
            userId,
            contentInputId,
            campaignId: source.campaignId,
            body: option.mainPostText,
            postType: option.postType,
            tone: option.tone,
            suggestedAudience: option.suggestedAudience,
            suggestedScheduleAt: parseOptionalDate(option.suggestedScheduleTime),
            contentPillar: option.suggestedContentPillar,
            characterCount: option.characterCount || characterCount(option.mainPostText),
            confidenceScore: option.confidenceScore,
            reasoningSummary: option.reasoningSummary,
            status: "NEEDS_REVIEW",
          },
        }),
      ),
    );

    await prisma.contentInput.update({
      where: { id: contentInputId },
      data: { status: "GENERATED" },
    });
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: "completed", output: result as never, completedAt: new Date() },
    });

    return { drafts, result };
  } catch (error) {
    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        error: redactSecrets(error),
        completedAt: new Date(),
      },
    });
    throw error;
  }
}

export async function generateThreadDraft(userId: string, contentInputId: string) {
  const brand = await getBrandContext(userId);
  const provider = await resolveAIProvider(userId);
  const input = await toRawInputContext(contentInputId, userId);
  const source = await prisma.contentInput.findUniqueOrThrow({ where: { id: contentInputId } });
  const result = await provider.generateThread(input, brand);
  const body = result.posts.join("\n\n");

  const draft = await prisma.draftPost.create({
    data: {
      userId,
      contentInputId,
      campaignId: source.campaignId,
      body,
      postType: "thread",
      tone: result.tone,
      suggestedAudience: result.suggestedAudience,
      suggestedScheduleAt: parseOptionalDate(result.suggestedScheduleTime),
      characterCount: characterCount(body),
      confidenceScore: result.confidenceScore,
      reasoningSummary: result.reasoningSummary,
      status: "NEEDS_REVIEW",
      threadParts: {
        create: result.posts.map((post, position) => ({
          position,
          body: post,
          characterCount: characterCount(post),
        })),
      },
    },
    include: { threadParts: { orderBy: { position: "asc" } } },
  });

  return { draft, result };
}
