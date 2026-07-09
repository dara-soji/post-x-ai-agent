import { describe, expect, it } from "vitest";
import {
  campaignSchema,
  campaignSlotCreateSchema,
  campaignSlotUpdateSchema,
  publishFlowSchema,
} from "../src/lib/validation/api";
import { generateCampaignSlotTimes, zonedCampaignDate } from "../src/lib/campaigns/slots";

describe("campaign cadence", () => {
  it("generates only selected weekdays across partial weeks", () => {
    const slots = generateCampaignSlotTimes({
      startsOn: "2026-07-01",
      endsOn: "2026-07-10",
      postsPerWeek: 3,
      postingDays: [1, 3, 5],
      defaultPostTime: "09:00",
      timezone: "Europe/London",
    });
    expect(slots.map((slot) => slot.toISOString())).toEqual([
      "2026-07-01T08:00:00.000Z",
      "2026-07-03T08:00:00.000Z",
      "2026-07-06T08:00:00.000Z",
      "2026-07-08T08:00:00.000Z",
      "2026-07-10T08:00:00.000Z",
    ]);
  });

  it("keeps the selected local time across daylight-saving changes", () => {
    expect(zonedCampaignDate("2026-03-28", "09:00", "Europe/London").toISOString()).toBe(
      "2026-03-28T09:00:00.000Z",
    );
    expect(zonedCampaignDate("2026-03-30", "09:00", "Europe/London").toISOString()).toBe(
      "2026-03-30T08:00:00.000Z",
    );
  });

  it("allows up to 21 weekly posts across fewer selected days", () => {
    const campaign = campaignSchema.parse({
      name: "Launch",
      purpose: "Introduce the product",
      startsOn: "2026-07-01",
      endsOn: "2026-07-31",
      postsPerWeek: 21,
      postingDays: [1, 3, 5],
      defaultPostTime: "09:00",
      timezone: "Europe/London",
    });
    expect(campaign.postsPerWeek).toBe(21);
  });

  it("creates multiple slots per selected day", () => {
    const slots = generateCampaignSlotTimes({
      startsOn: "2026-07-06",
      endsOn: "2026-07-12",
      postsPerWeek: 8,
      postingDays: [1, 3, 5],
      defaultPostTime: "09:00",
      timezone: "Europe/London",
    });
    expect(slots).toHaveLength(8);
    expect(slots.filter((slot) => slot.toISOString() === "2026-07-06T08:00:00.000Z")).toHaveLength(3);
  });

  it("validates manual slot creation and partial date or time changes", () => {
    expect(campaignSlotCreateSchema.parse({ date: "2026-07-06", time: "14:30" })).toEqual({
      date: "2026-07-06",
      time: "14:30",
    });
    expect(campaignSlotUpdateSchema.parse({ date: "2026-07-07" })).toEqual({ date: "2026-07-07" });
    expect(campaignSlotUpdateSchema.parse({ time: "16:45" })).toEqual({ time: "16:45" });
    expect(() => campaignSlotUpdateSchema.parse({})).toThrow();
    expect(() => campaignSlotCreateSchema.parse({ date: "2026-07-06", time: "25:00" })).toThrow();
  });

  it("validates unified publish-flow destinations", () => {
    expect(publishFlowSchema.parse({ action: "post_now" })).toEqual({ action: "post_now" });
    expect(publishFlowSchema.parse({
      action: "schedule_once",
      scheduledAt: "2026-07-07T09:00:00.000Z",
      timezone: "Europe/London",
    })).toEqual({
      action: "schedule_once",
      scheduledAt: "2026-07-07T09:00:00.000Z",
      timezone: "Europe/London",
    });
    expect(publishFlowSchema.parse({
      action: "campaign_slot",
      campaignId: "campaign_123",
      date: "2026-07-07",
      time: "09:00",
    })).toEqual({
      action: "campaign_slot",
      campaignId: "campaign_123",
      date: "2026-07-07",
      time: "09:00",
    });
    expect(() => publishFlowSchema.parse({ action: "campaign_slot", campaignId: "campaign_123" })).toThrow();
  });
});
