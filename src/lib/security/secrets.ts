import crypto from "node:crypto";

const VERSION = "v1";

function getKey() {
  const raw = process.env.APP_ENCRYPTION_KEY || process.env.AUTH_SECRET;
  if (!raw && process.env.NODE_ENV === "production") {
    throw new Error("APP_ENCRYPTION_KEY is required in production");
  }

  if (!raw) {
    return crypto
      .createHash("sha256")
      .update("postpilot-x-dev-only-encryption-key")
      .digest();
  }

  const base64 = Buffer.from(raw, "base64");
  if (base64.length === 32) return base64;

  return crypto.createHash("sha256").update(raw).digest();
}

export function encryptSecret(value: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(":");
}

export function decryptSecret(value: string | null | undefined) {
  if (!value) return null;
  const [version, ivRaw, tagRaw, ciphertextRaw] = value.split(":");
  if (version !== VERSION || !ivRaw || !tagRaw || !ciphertextRaw) {
    throw new Error("Unsupported encrypted secret format");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(ivRaw, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextRaw, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function redactSecrets(input: unknown) {
  const text = stringifyForRedaction(input);
  return text.replaceAll(/(sk-[A-Za-z0-9_-]{12,}|xox[baprs]-[A-Za-z0-9-]+|Bearer\s+[A-Za-z0-9._-]+)/g, "[redacted]");
}

function stringifyForRedaction(input: unknown) {
  if (input instanceof Error) {
    return `${input.name}: ${input.message}`;
  }

  if (typeof input === "string") {
    return input;
  }

  try {
    const json = JSON.stringify(input);
    return json ?? String(input);
  } catch {
    return String(input);
  }
}
