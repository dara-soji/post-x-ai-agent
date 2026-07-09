import { describe, expect, it } from "vitest";
import { parseOptionalDate } from "../src/lib/api/content";

describe("content generation helpers", () => {
  it("converts valid AI schedule suggestions to dates", () => {
    expect(parseOptionalDate("2026-06-18T10:30:00.000Z")?.toISOString()).toBe(
      "2026-06-18T10:30:00.000Z",
    );
  });

  it("ignores blank or invalid AI schedule suggestions", () => {
    expect(parseOptionalDate("")).toBeUndefined();
    expect(parseOptionalDate(null)).toBeUndefined();
    expect(parseOptionalDate("next Tuesday after lunch")).toBeUndefined();
  });
});
