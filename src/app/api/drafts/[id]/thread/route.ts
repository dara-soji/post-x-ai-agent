import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { threadPartsSchema } from "@/lib/validation/api";
import { characterCount } from "@/lib/utils";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = threadPartsSchema.parse(await request.json());
    const draft = await prisma.draftPost.findFirstOrThrow({
      where: { id, userId: user.id, postType: "thread" },
    });
    if (!["RAW_INPUT", "AI_GENERATED", "NEEDS_REVIEW", "EDITED"].includes(draft.status)) {
      throw new Error("Approved or scheduled threads cannot be edited.");
    }
    const joined = body.parts.join("\n\n");
    return prisma.$transaction(async (tx) => {
      await tx.draftThreadPart.deleteMany({ where: { draftPostId: draft.id } });
      await tx.draftThreadPart.createMany({
        data: body.parts.map((part, position) => ({
          draftPostId: draft.id,
          position,
          body: part,
          characterCount: characterCount(part),
        })),
      });
      return tx.draftPost.update({
        where: { id: draft.id },
        data: { body: joined, characterCount: characterCount(joined), status: "EDITED" },
        include: { threadParts: { orderBy: { position: "asc" } } },
      });
    });
  });
}
