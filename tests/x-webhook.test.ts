import { describe, expect, it } from "vitest";
import { createCrcResponseToken, verifyXWebhookSignature } from "../src/lib/x/webhook";

describe("X webhook security", () => {
  it("builds CRC response tokens from the raw crc token and consumer secret", () => {
    expect(createCrcResponseToken("test", "secret")).toBe(
      "sha256=Aymga2LNFrM+tnkr6MYLFY2Jou46h2/Omogeu0iMCRQ=",
    );
  });

  it("verifies event delivery signatures against the raw payload", () => {
    const payload = JSON.stringify({ event: "hello" });
    const signature = createCrcResponseToken(payload, "secret");

    expect(verifyXWebhookSignature(payload, signature, "secret")).toBe(true);
    expect(verifyXWebhookSignature(`${payload}\n`, signature, "secret")).toBe(false);
    expect(verifyXWebhookSignature(payload, null, "secret")).toBe(false);
  });
});
