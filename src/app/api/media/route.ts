import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { saveUpload } from "@/lib/storage/local";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const contentInputId = String(form.get("contentInputId") || "");
    const saved = await saveUpload(file, user.id);
    const sourceType = saved.mimeType.startsWith("video/") ? "VIDEO" : "IMAGE";

    const asset = await prisma.mediaAsset.create({
      data: {
        userId: user.id,
        contentInputId: contentInputId || null,
        fileName: saved.fileName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
        sourceType,
      },
    });

    return { asset };
  });
}
