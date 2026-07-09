-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- AlterEnum
ALTER TYPE "ScheduleStatus" ADD VALUE 'PAUSED' AFTER 'SCHEDULED';

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "startsOn" TIMESTAMP(3) NOT NULL,
    "endsOn" TIMESTAMP(3) NOT NULL,
    "postsPerWeek" INTEGER NOT NULL,
    "postingDays" INTEGER[] NOT NULL,
    "defaultPostTime" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignSlot" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "draftPostId" TEXT,
    "plannedAt" TIMESTAMP(3) NOT NULL,
    "ideaTitle" TEXT,
    "ideaDescription" TEXT NOT NULL DEFAULT '',
    "contentPillar" TEXT,
    "postType" TEXT NOT NULL DEFAULT 'single',
    "needsReschedule" BOOLEAN NOT NULL DEFAULT false,
    "rescheduleReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CampaignSlot_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ContentInput" ADD COLUMN "campaignId" TEXT;
ALTER TABLE "DraftPost" ADD COLUMN "campaignId" TEXT;
ALTER TABLE "ScheduledPost" ADD COLUMN "campaignSlotId" TEXT;

-- Preserve planner plans as draft campaigns.
INSERT INTO "Campaign" (
    "id", "userId", "name", "purpose", "startsOn", "endsOn",
    "postsPerWeek", "postingDays", "defaultPostTime", "timezone", "status",
    "createdAt", "updatedAt"
)
SELECT
    'campaign-plan-' || cp."id",
    cp."userId",
    cp."title",
    'Imported from the legacy planner.',
    cp."startsAt",
    cp."endsAt",
    GREATEST(1, LEAST(7, CEIL(COUNT(cpi."id")::numeric / GREATEST(1, CEIL(EXTRACT(EPOCH FROM (cp."endsAt" - cp."startsAt")) / 604800.0)))::integer)),
    COALESCE(
      ARRAY_AGG(DISTINCT EXTRACT(ISODOW FROM cpi."plannedFor")::integer)
        FILTER (WHERE cpi."plannedFor" IS NOT NULL),
      ARRAY[EXTRACT(ISODOW FROM cp."startsAt")::integer]
    ),
    COALESCE(TO_CHAR(MIN(cpi."plannedFor"), 'HH24:MI'), '09:00'),
    'UTC',
    'DRAFT'::"CampaignStatus",
    cp."createdAt",
    cp."updatedAt"
FROM "ContentPlan" cp
LEFT JOIN "ContentPlanItem" cpi ON cpi."contentPlanId" = cp."id"
GROUP BY cp."id";

INSERT INTO "CampaignSlot" (
    "id", "campaignId", "plannedAt", "ideaTitle", "ideaDescription",
    "contentPillar", "postType", "createdAt", "updatedAt"
)
SELECT
    'campaign-slot-plan-' || cpi."id",
    'campaign-plan-' || cpi."contentPlanId",
    cpi."plannedFor",
    cpi."title",
    cpi."description",
    cpi."contentPillar",
    cpi."postType",
    cpi."createdAt",
    cpi."createdAt"
FROM "ContentPlanItem" cpi;

-- Preserve distinct legacy text labels as draft campaigns when they do not
-- already match an imported planner title for the same user.
INSERT INTO "Campaign" (
    "id", "userId", "name", "purpose", "startsOn", "endsOn",
    "postsPerWeek", "postingDays", "defaultPostTime", "timezone", "status",
    "createdAt", "updatedAt"
)
SELECT
    'campaign-label-' || MD5(ci."userId" || ':' || ci."campaign"),
    ci."userId",
    ci."campaign",
    'Imported from legacy inbox campaign labels.',
    MIN(ci."createdAt"),
    GREATEST(MAX(ci."createdAt"), MIN(ci."createdAt") + INTERVAL '6 days'),
    1,
    ARRAY[EXTRACT(ISODOW FROM MIN(ci."createdAt"))::integer],
    '09:00',
    'UTC',
    'DRAFT'::"CampaignStatus",
    MIN(ci."createdAt"),
    MAX(ci."updatedAt")
FROM "ContentInput" ci
WHERE ci."campaign" IS NOT NULL
  AND BTRIM(ci."campaign") <> ''
  AND NOT EXISTS (
    SELECT 1 FROM "Campaign" c
    WHERE c."userId" = ci."userId" AND LOWER(c."name") = LOWER(ci."campaign")
  )
GROUP BY ci."userId", ci."campaign";

UPDATE "ContentInput" ci
SET "campaignId" = c."id"
FROM "Campaign" c
WHERE ci."campaign" IS NOT NULL
  AND c."userId" = ci."userId"
  AND LOWER(c."name") = LOWER(ci."campaign");

UPDATE "DraftPost" d
SET "campaignId" = ci."campaignId"
FROM "ContentInput" ci
WHERE d."contentInputId" = ci."id";

ALTER TABLE "ContentInput" DROP COLUMN "campaign";
DROP TABLE "ContentPlanItem";
DROP TABLE "ContentPlan";
DROP TYPE "PlanStatus";

CREATE UNIQUE INDEX "CampaignSlot_draftPostId_key" ON "CampaignSlot"("draftPostId");
CREATE UNIQUE INDEX "ScheduledPost_campaignSlotId_key" ON "ScheduledPost"("campaignSlotId");
CREATE INDEX "Campaign_userId_status_idx" ON "Campaign"("userId", "status");
CREATE INDEX "CampaignSlot_campaignId_plannedAt_idx" ON "CampaignSlot"("campaignId", "plannedAt");

ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContentInput" ADD CONSTRAINT "ContentInput_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DraftPost" ADD CONSTRAINT "DraftPost_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CampaignSlot" ADD CONSTRAINT "CampaignSlot_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignSlot" ADD CONSTRAINT "CampaignSlot_draftPostId_fkey"
  FOREIGN KEY ("draftPostId") REFERENCES "DraftPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ScheduledPost" ADD CONSTRAINT "ScheduledPost_campaignSlotId_fkey"
  FOREIGN KEY ("campaignSlotId") REFERENCES "CampaignSlot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
