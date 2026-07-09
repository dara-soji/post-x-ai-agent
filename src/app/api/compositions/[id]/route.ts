import { withApiUser } from "@/lib/http";
import { getComposition } from "@/lib/compositions/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    return getComposition(user.id, id);
  });
}
