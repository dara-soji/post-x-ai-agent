import { withApiUser } from "@/lib/http";
import { compositionSaveSchema } from "@/lib/validation/api";
import { saveBlocksAsPosts, saveBlocksAsThread } from "@/lib/compositions/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = compositionSaveSchema.parse(await request.json());
    if (body.mode === "thread") {
      return { draft: await saveBlocksAsThread(user.id, id, body.blockIds) };
    }
    return { drafts: await saveBlocksAsPosts(user.id, id, body.blockIds) };
  });
}
