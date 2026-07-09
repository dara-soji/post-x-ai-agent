import { withApiUser } from "@/lib/http";
import { compositionBlockSchema } from "@/lib/validation/api";
import { addBlock } from "@/lib/compositions/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = compositionBlockSchema.parse(await request.json());
    return { block: await addBlock(user.id, id, body.body) };
  });
}
