import "server-only";

import { prisma } from "@/lib/db";
import { getBrandContext, resolveAIProvider } from "@/lib/ai/provider";
import { toRawInputContext } from "@/lib/api/content";
import { characterCount } from "@/lib/utils";
import { redactSecrets } from "@/lib/security/secrets";
import type { Prisma } from "@/generated/prisma/client";

const editableDraftStatuses = ["RAW_INPUT", "AI_GENERATED", "NEEDS_REVIEW", "EDITED"];

export async function getComposition(userId: string, id: string) {
  const composition = await prisma.contentComposition.findFirstOrThrow({
    where: { id, userId },
    include: {
      contentInput: { include: { campaign: true } },
      blocks: {
        where: { archivedAt: null },
        include: { currentDraft: true },
        orderBy: { position: "asc" },
      },
    },
  });
  const versions = await prisma.contentComposition.findMany({
    where: { userId, contentInputId: composition.contentInputId },
    select: { id: true, version: true, createdAt: true },
    orderBy: { version: "desc" },
  });
  return { composition, versions };
}

export async function generateComposition(userId: string, contentInputId: string, requestedPostCount?: number) {
  const input = await toRawInputContext(contentInputId, userId);
  const source = await prisma.contentInput.findFirstOrThrow({ where: { id: contentInputId, userId } });
  const brand = await getBrandContext(userId);
  const provider = await resolveAIProvider(userId);
  const latest = await prisma.contentComposition.aggregate({
    where: { contentInputId, userId },
    _max: { version: true },
  });
  const version = (latest._max.version || 0) + 1;
  const run = await prisma.agentRun.create({
    data: {
      userId,
      contentInputId,
      providerMode: provider.mode,
      action: "generateContentSeries",
      input: { ...input, requestedPostCount } as never,
    },
  });

  try {
    const result = await provider.generateContentSeries(input, brand, requestedPostCount);
    const posts = requestedPostCount ? result.posts.slice(0, requestedPostCount) : result.posts.slice(0, 10);
    if (requestedPostCount && posts.length !== requestedPostCount) {
      throw new Error(`The AI did not return the requested ${requestedPostCount} posts.`);
    }
    const composition = await prisma.contentComposition.create({
      data: {
        userId,
        contentInputId,
        version,
        requestedPostCount: requestedPostCount || result.suggestedCount,
        blocks: {
          create: posts.map((post, position) => ({
            position,
            body: post.body,
            characterCount: characterCount(post.body),
            source: "AI",
          })),
        },
      },
      include: { blocks: { orderBy: { position: "asc" } } },
    });
    await prisma.contentInput.update({ where: { id: source.id }, data: { status: "GENERATED" } });
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: "completed", output: result as never, completedAt: new Date() },
    });
    return composition;
  } catch (error) {
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: "failed", error: redactSecrets(error), completedAt: new Date() },
    });
    throw error;
  }
}

async function ownedBlock(userId: string, compositionId: string, blockId: string) {
  return prisma.compositionBlock.findFirstOrThrow({
    where: { id: blockId, compositionId, composition: { userId }, archivedAt: null },
    include: { currentDraft: true, composition: { include: { contentInput: true } } },
  });
}

async function createDraftForBlock(block: Awaited<ReturnType<typeof ownedBlock>>) {
  const draft = await prisma.draftPost.create({
    data: {
      userId: block.composition.userId,
      contentInputId: block.composition.contentInputId,
      campaignId: block.composition.contentInput.campaignId,
      sourceBlockId: block.id,
      body: block.body,
      postType: "single",
      characterCount: characterCount(block.body),
      reasoningSummary: "Saved from the multi-post composition workspace.",
      status: "NEEDS_REVIEW",
    },
  });
  await prisma.compositionBlock.update({ where: { id: block.id }, data: { currentDraftId: draft.id } });
  return draft;
}

export async function updateBlock(userId: string, compositionId: string, blockId: string, body: string) {
  const block = await ownedBlock(userId, compositionId, blockId);
  await prisma.compositionBlock.update({
    where: { id: block.id },
    data: { body, characterCount: characterCount(body) },
  });
  if (block.currentDraft) {
    if (editableDraftStatuses.includes(block.currentDraft.status)) {
      await prisma.draftPost.update({
        where: { id: block.currentDraft.id },
        data: { body, characterCount: characterCount(body), status: "EDITED" },
      });
    } else {
      await createDraftForBlock({ ...block, body } as typeof block);
    }
  }
  return prisma.compositionBlock.findUniqueOrThrow({
    where: { id: block.id },
    include: { currentDraft: true },
  });
}

async function normalizePositions(tx: Prisma.TransactionClient, compositionId: string) {
  const blocks = await tx.compositionBlock.findMany({
    where: { compositionId, archivedAt: null },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
  for (const [position, block] of blocks.entries()) {
    if (block.position !== position) await tx.compositionBlock.update({ where: { id: block.id }, data: { position } });
  }
}

export async function addBlock(userId: string, compositionId: string, body: string) {
  const composition = await prisma.contentComposition.findFirstOrThrow({ where: { id: compositionId, userId } });
  const count = await prisma.compositionBlock.count({ where: { compositionId: composition.id, archivedAt: null } });
  return prisma.compositionBlock.create({
    data: { compositionId: composition.id, position: count, body, characterCount: characterCount(body), source: "MANUAL" },
  });
}

export async function archiveBlock(userId: string, compositionId: string, blockId: string) {
  const block = await ownedBlock(userId, compositionId, blockId);
  await prisma.$transaction(async (tx) => {
    await tx.compositionBlock.update({ where: { id: block.id }, data: { archivedAt: new Date() } });
    await normalizePositions(tx, compositionId);
  });
}

export async function reorderBlocks(userId: string, compositionId: string, blockIds: string[]) {
  const composition = await prisma.contentComposition.findFirstOrThrow({
    where: { id: compositionId, userId },
    include: { blocks: { where: { archivedAt: null }, select: { id: true } } },
  });
  const existing = new Set(composition.blocks.map((block) => block.id));
  if (existing.size !== blockIds.length || blockIds.some((id) => !existing.has(id))) {
    throw new Error("The reorder request must include every active card exactly once.");
  }
  await prisma.$transaction(
    blockIds.map((id, position) => prisma.compositionBlock.update({ where: { id }, data: { position } })),
  );
}

export async function splitBlock(
  userId: string,
  compositionId: string,
  blockId: string,
  options: { mode: "cursor" | "ai"; offset?: number; count?: number },
) {
  const block = await ownedBlock(userId, compositionId, blockId);
  let bodies: string[];
  if (options.mode === "cursor") {
    const offset = options.offset || 0;
    if (offset <= 0 || offset >= block.body.length) throw new Error("Place the cursor inside the card before splitting.");
    bodies = [block.body.slice(0, offset).trim(), block.body.slice(offset).trim()].filter(Boolean);
  } else {
    const count = options.count || 2;
    const brand = await getBrandContext(userId);
    const provider = await resolveAIProvider(userId);
    const result = await provider.splitContent(block.body, count, brand);
    bodies = result.posts.slice(0, count).map((post) => post.body);
    if (bodies.length !== count) throw new Error(`The AI did not return the requested ${count} posts.`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.compositionBlock.update({ where: { id: block.id }, data: { archivedAt: new Date() } });
    await tx.compositionBlock.updateMany({
      where: { compositionId, archivedAt: null, position: { gt: block.position } },
      data: { position: { increment: bodies.length - 1 } },
    });
    await tx.compositionBlock.createMany({
      data: bodies.map((body, index) => ({
        compositionId,
        position: block.position + index,
        body,
        characterCount: characterCount(body),
        source: options.mode === "ai" ? "AI" : "MANUAL",
      })),
    });
    await normalizePositions(tx, compositionId);
  });
}

export async function mergeBlocks(userId: string, compositionId: string, blockIds: string[]) {
  const blocks = await prisma.compositionBlock.findMany({
    where: { id: { in: blockIds }, compositionId, composition: { userId }, archivedAt: null },
    orderBy: { position: "asc" },
  });
  if (blocks.length !== new Set(blockIds).size || blocks.length < 2) throw new Error("Select at least two valid cards.");
  const body = blocks.map((block) => block.body.trim()).join("\n\n");
  await prisma.$transaction(async (tx) => {
    await tx.compositionBlock.updateMany({ where: { id: { in: blockIds } }, data: { archivedAt: new Date() } });
    await tx.compositionBlock.create({
      data: {
        compositionId,
        position: blocks[0].position,
        body,
        characterCount: characterCount(body),
        source: "MANUAL",
      },
    });
    await normalizePositions(tx, compositionId);
  });
}

export async function polishBlock(userId: string, compositionId: string, blockId: string) {
  const block = await ownedBlock(userId, compositionId, blockId);
  const brand = await getBrandContext(userId);
  const provider = await resolveAIProvider(userId);
  const result = await provider.rewriteDraft(
    block.body,
    "Polish this merged post into one cohesive standalone post without changing its meaning.",
    brand,
  );
  return updateBlock(userId, compositionId, blockId, result.body);
}

export async function saveBlocksAsPosts(userId: string, compositionId: string, blockIds: string[]) {
  const drafts = [];
  for (const blockId of blockIds) {
    const block = await ownedBlock(userId, compositionId, blockId);
    if (block.characterCount > 280) throw new Error("Standalone posts must be 280 characters or fewer.");
    if (block.currentDraft && editableDraftStatuses.includes(block.currentDraft.status)) {
      drafts.push(await prisma.draftPost.update({
        where: { id: block.currentDraft.id },
        data: { body: block.body, characterCount: characterCount(block.body), status: "EDITED" },
      }));
    } else {
      drafts.push(await createDraftForBlock(block));
    }
  }
  return drafts;
}

export async function saveBlocksAsThread(userId: string, compositionId: string, blockIds: string[]) {
  const composition = await prisma.contentComposition.findFirstOrThrow({
    where: { id: compositionId, userId },
    include: { contentInput: true },
  });
  const blocks = await prisma.compositionBlock.findMany({
    where: { id: { in: blockIds }, compositionId, archivedAt: null },
    orderBy: { position: "asc" },
  });
  if (blocks.length !== new Set(blockIds).size || blocks.length < 2) throw new Error("Select at least two cards for a thread.");
  if (blocks.some((block) => block.characterCount > 280)) throw new Error("Every thread part must be 280 characters or fewer.");
  const body = blocks.map((block) => block.body).join("\n\n");
  return prisma.draftPost.create({
    data: {
      userId,
      contentInputId: composition.contentInputId,
      campaignId: composition.contentInput.campaignId,
      body,
      postType: "thread",
      characterCount: characterCount(body),
      reasoningSummary: "Thread snapshot saved from the multi-post composition workspace.",
      status: "NEEDS_REVIEW",
      threadParts: {
        create: blocks.map((block, position) => ({
          position,
          body: block.body,
          characterCount: block.characterCount,
        })),
      },
    },
    include: { threadParts: { orderBy: { position: "asc" } } },
  });
}
