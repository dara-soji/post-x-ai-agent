import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { draftUpdateSchema } from "@/lib/validation/api";
import { characterCount } from "@/lib/utils";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = draftUpdateSchema.parse(await request.json());
    const ownedDraft = await prisma.draftPost.findFirstOrThrow({
      where: { id, userId: user.id },
    });
    const draft = await prisma.draftPost.update({
      where: { id: ownedDraft.id },
      data: {
        body: body.body,
        status: body.status || "EDITED",
        characterCount: characterCount(body.body),
      },
    });
    return { draft };
  });
}

export async function DELETE(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const ownedDraft = await prisma.draftPost.findFirstOrThrow({
      where: { id, userId: user.id },
    });
    const draft = await prisma.draftPost.update({
      where: { id: ownedDraft.id },
      data: { status: "CANCELLED" },
    });
    return { draft };
  });
}
