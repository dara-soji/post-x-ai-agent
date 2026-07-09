CREATE TYPE "CompositionStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "CompositionBlockSource" AS ENUM ('AI', 'MANUAL');

CREATE TABLE "ContentComposition" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contentInputId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "requestedPostCount" INTEGER,
    "status" "CompositionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContentComposition_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CompositionBlock" (
    "id" TEXT NOT NULL,
    "compositionId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "characterCount" INTEGER NOT NULL,
    "source" "CompositionBlockSource" NOT NULL DEFAULT 'AI',
    "currentDraftId" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CompositionBlock_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DraftThreadPart" (
    "id" TEXT NOT NULL,
    "draftPostId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "characterCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DraftThreadPart_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ThreadPublicationPart" (
    "id" TEXT NOT NULL,
    "scheduledPostId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "xPostId" TEXT NOT NULL,
    "postedUrl" TEXT NOT NULL,
    "postedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ThreadPublicationPart_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "DraftPost" ADD COLUMN "sourceBlockId" TEXT;

INSERT INTO "DraftThreadPart" (
    "id", "draftPostId", "position", "body", "characterCount", "createdAt", "updatedAt"
)
SELECT
    'thread-part-' || d."id" || '-' || parts.ordinality,
    d."id",
    parts.ordinality::integer - 1,
    parts.body,
    CHAR_LENGTH(parts.body),
    d."createdAt",
    d."updatedAt"
FROM "DraftPost" d
CROSS JOIN LATERAL jsonb_array_elements_text(d."thread") WITH ORDINALITY AS parts(body, ordinality)
WHERE d."thread" IS NOT NULL AND jsonb_typeof(d."thread") = 'array';

ALTER TABLE "DraftPost" DROP COLUMN "thread";

CREATE UNIQUE INDEX "ContentComposition_contentInputId_version_key" ON "ContentComposition"("contentInputId", "version");
CREATE INDEX "ContentComposition_userId_updatedAt_idx" ON "ContentComposition"("userId", "updatedAt");
CREATE UNIQUE INDEX "CompositionBlock_currentDraftId_key" ON "CompositionBlock"("currentDraftId");
CREATE INDEX "CompositionBlock_compositionId_position_idx" ON "CompositionBlock"("compositionId", "position");
CREATE UNIQUE INDEX "DraftThreadPart_draftPostId_position_key" ON "DraftThreadPart"("draftPostId", "position");
CREATE UNIQUE INDEX "ThreadPublicationPart_scheduledPostId_position_key" ON "ThreadPublicationPart"("scheduledPostId", "position");

ALTER TABLE "ContentComposition" ADD CONSTRAINT "ContentComposition_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContentComposition" ADD CONSTRAINT "ContentComposition_contentInputId_fkey"
  FOREIGN KEY ("contentInputId") REFERENCES "ContentInput"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompositionBlock" ADD CONSTRAINT "CompositionBlock_compositionId_fkey"
  FOREIGN KEY ("compositionId") REFERENCES "ContentComposition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompositionBlock" ADD CONSTRAINT "CompositionBlock_currentDraftId_fkey"
  FOREIGN KEY ("currentDraftId") REFERENCES "DraftPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DraftPost" ADD CONSTRAINT "DraftPost_sourceBlockId_fkey"
  FOREIGN KEY ("sourceBlockId") REFERENCES "CompositionBlock"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DraftThreadPart" ADD CONSTRAINT "DraftThreadPart_draftPostId_fkey"
  FOREIGN KEY ("draftPostId") REFERENCES "DraftPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ThreadPublicationPart" ADD CONSTRAINT "ThreadPublicationPart_scheduledPostId_fkey"
  FOREIGN KEY ("scheduledPostId") REFERENCES "ScheduledPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
