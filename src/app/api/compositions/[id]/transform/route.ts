import { withApiUser } from "@/lib/http";
import { compositionTransformSchema } from "@/lib/validation/api";
import {
  mergeBlocks,
  polishBlock,
  reorderBlocks,
  splitBlock,
} from "@/lib/compositions/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = compositionTransformSchema.parse(await request.json());
    if (body.action === "reorder") await reorderBlocks(user.id, id, body.blockIds);
    if (body.action === "merge") await mergeBlocks(user.id, id, body.blockIds);
    if (body.action === "polish") await polishBlock(user.id, id, body.blockId);
    if (body.action === "split") {
      await splitBlock(user.id, id, body.blockId, {
        mode: body.mode,
        offset: body.offset,
        count: body.count,
      });
    }
    return { ok: true };
  });
}
