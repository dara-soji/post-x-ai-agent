import { withApiUser } from "@/lib/http";
import { activateCampaign } from "@/lib/campaigns/scheduling";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    await activateCampaign(id, user.id);
    return { ok: true };
  });
}
