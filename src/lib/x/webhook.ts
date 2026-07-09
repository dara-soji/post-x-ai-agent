import crypto from "node:crypto";

export function createCrcResponseToken(crcToken: string, consumerSecret: string) {
  const hmac = crypto.createHmac("sha256", consumerSecret).update(crcToken).digest("base64");
  return `sha256=${hmac}`;
}

export function verifyXWebhookSignature(payload: string, signature: string | null, consumerSecret: string) {
  if (!signature) return false;
  const expected = createCrcResponseToken(payload, consumerSecret);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(actualBuffer, expectedBuffer)
  );
}
