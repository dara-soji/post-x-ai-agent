import "server-only";

import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { createId } from "@paralleldrive/cuid2";

const uploadRoot = path.join(process.cwd(), "storage", "uploads");

export async function saveUpload(file: File, userId: string) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replaceAll(/[^a-zA-Z0-9._-]/g, "_");
  const key = path.join(userId, `${createId()}-${safeName}`);
  const fullPath = path.join(uploadRoot, key);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, bytes);

  return {
    storageKey: key,
    fileName: safeName,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: bytes.length,
  };
}

export async function readUpload(storageKey: string) {
  const fullPath = path.join(uploadRoot, storageKey);
  const root = path.resolve(uploadRoot);
  const resolved = path.resolve(fullPath);
  if (!resolved.startsWith(root)) {
    throw new Error("Invalid storage key");
  }

  const [buffer, stats] = await Promise.all([readFile(resolved), stat(resolved)]);
  return { buffer, stats };
}
