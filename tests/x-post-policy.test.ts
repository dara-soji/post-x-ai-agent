import { afterEach, describe, expect, it } from "vitest";
import { assertPublishablePostText, getMaxPostCharacters } from "../src/lib/x/post-policy";

describe("X post publishing policy", () => {
  afterEach(() => {
    delete process.env.X_MAX_POST_CHARS;
  });

  it("defaults to the normal 280 character X post limit", () => {
    expect(getMaxPostCharacters()).toBe(280);
  });

  it("rejects posts above the configured limit before calling X", () => {
    process.env.X_MAX_POST_CHARS = "10";

    expect(() => assertPublishablePostText("short")).not.toThrow();
    expect(() => assertPublishablePostText("this is too long")).toThrow(
      "Shorten it to 10 characters",
    );
  });
});
