UPDATE "CampaignSlot" AS slot
SET
  "needsReschedule" = false,
  "rescheduleReason" = NULL
FROM "ScheduledPost" AS scheduled
WHERE scheduled."campaignSlotId" = slot."id"
  AND scheduled."status" IN ('POSTING', 'POSTED');
