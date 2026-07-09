import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, redactSecrets } from "../src/lib/security/secrets";

describe("secret storage", () => {
  it("round trips encrypted values without storing plaintext", () => {
    const encrypted = encryptSecret("sk-test-secret-value");
    expect(encrypted).not.toContain("sk-test-secret-value");
    expect(decryptSecret(encrypted)).toBe("sk-test-secret-value");
  });

  it("redacts common bearer and API-key shapes", () => {
    expect(redactSecrets("Bearer abc.def_123 and sk-1234567890abcd")).toContain("[redacted]");
  });

  it("keeps Error messages readable when redacting", () => {
    const redacted = redactSecrets(new Error("X API post failed (403): Bearer abc.def_123"));
    expect(redacted).toContain("X API post failed (403)");
    expect(redacted).toContain("[redacted]");
  });
});
