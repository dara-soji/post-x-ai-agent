import { withApiUser } from "@/lib/http";
import { createCampaignSlot } from "@/lib/campaigns/service";
import { campaignSlotCreateSchema } from "@/lib/validation/api";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const input = campaignSlotCreateSchema.parse(await request.json());
    const slot = await createCampaignSlot({ userId: user.id, campaignId: id, ...input });
    return { slot };
  });
}
