import { TZDate } from "@date-fns/tz";
import { addDays, isAfter } from "date-fns";

export type CampaignCadence = {
  startsOn: string;
  endsOn: string;
  postsPerWeek: number;
  postingDays: number[];
  defaultPostTime: string;
  timezone: string;
};

function dateParts(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error("Invalid campaign date");
  return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
}

export function zonedCampaignDate(date: string, time: string, timezone: string) {
  const { year, month, day } = dateParts(date);
  const [hour, minute] = time.split(":").map(Number);
  const zoned = new TZDate(year, month, day, hour, minute, 0, timezone);
  return new Date(zoned.getTime());
}

export function generateCampaignSlotTimes(cadence: CampaignCadence) {
  const start = zonedCampaignDate(cadence.startsOn, "12:00", cadence.timezone);
  const end = zonedCampaignDate(cadence.endsOn, "12:00", cadence.timezone);
  if (isAfter(start, end)) throw new Error("Campaign end date must not precede its start date");

  const postingDays = [...cadence.postingDays].sort((a, b) => a - b);
  const baseSlotsPerDay = Math.floor(cadence.postsPerWeek / postingDays.length);
  const daysWithExtraSlot = cadence.postsPerWeek % postingDays.length;
  const slotsByDay = new Map(
    postingDays.map((day, index) => [day, baseSlotsPerDay + (index < daysWithExtraSlot ? 1 : 0)]),
  );
  const slots: Date[] = [];
  for (let cursor = start; !isAfter(cursor, end); cursor = addDays(cursor, 1)) {
    const local = new TZDate(cursor.getTime(), cadence.timezone);
    const isoWeekday = local.getDay() === 0 ? 7 : local.getDay();
    const slotsForDay = slotsByDay.get(isoWeekday) || 0;
    if (!slotsForDay) continue;
    const date = [
      local.getFullYear(),
      String(local.getMonth() + 1).padStart(2, "0"),
      String(local.getDate()).padStart(2, "0"),
    ].join("-");
    for (let index = 0; index < slotsForDay; index += 1) {
      slots.push(zonedCampaignDate(date, cadence.defaultPostTime, cadence.timezone));
    }
  }
  return slots;
}

export function dateOnly(value: Date, timezone: string) {
  const local = new TZDate(value.getTime(), timezone);
  return [
    local.getFullYear(),
    String(local.getMonth() + 1).padStart(2, "0"),
    String(local.getDate()).padStart(2, "0"),
  ].join("-");
}
