import { withApiUser } from "@/lib/http";
import { compositionBlockSchema } from "@/lib/validation/api";
import { archiveBlock, updateBlock } from "@/lib/compositions/service";

type RouteParams = { params: Promise<{ id: string; blockId: string }> };

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id, blockId } = await context.params;
    const body = compositionBlockSchema.parse(await request.json());
    return { block: await updateBlock(user.id, id, blockId, body.body) };
  });
}

export async function DELETE(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id, blockId } = await context.params;
    await archiveBlock(user.id, id, blockId);
    return { ok: true };
  });
}
