import { describe, expect, it } from "vitest";
import { extractXTrendCandidates } from "../src/lib/x/trends";

describe("X trend extraction", () => {
  it("prefers hashtags and repeated phrases from account tweets", () => {
    const candidates = extractXTrendCandidates([
      {
        id: "1",
        text: "Building in public with #AIWorkflow makes the messy work visible.",
        entities: { hashtags: [{ tag: "AIWorkflow" }] },
        public_metrics: { like_count: 10, reply_count: 2 },
      },
      {
        id: "2",
        text: "AI workflow notes: small systems beat big promises.",
        public_metrics: { like_count: 4 },
      },
    ]);

    expect(candidates[0].name).toBe("#AIWorkflow");
    expect(candidates.some((candidate) => candidate.name === "workflow notes")).toBe(true);
  });

  it("returns no candidates when there are no readable tweets", () => {
    expect(extractXTrendCandidates([])).toEqual([]);
  });
});
