import { withApiUser } from "@/lib/http";
import { campaignMoveSchema } from "@/lib/validation/api";
import { moveCampaignDraft } from "@/lib/campaigns/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = campaignMoveSchema.parse(await request.json());
    await moveCampaignDraft({ userId: user.id, campaignId: id, ...body });
    return { ok: true };
  });
}
