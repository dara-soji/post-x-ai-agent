ALTER TABLE "CampaignSlot"
ADD COLUMN "isManual" BOOLEAN NOT NULL DEFAULT false;

UPDATE "CampaignSlot"
SET "isManual" = true
WHERE "draftPostId" IS NOT NULL;
