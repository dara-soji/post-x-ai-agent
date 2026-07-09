import { withApiUser } from "@/lib/http";
import { deleteCampaignSlot, updateCampaignSlotTime } from "@/lib/campaigns/service";
import { campaignSlotUpdateSchema } from "@/lib/validation/api";

type RouteParams = { params: Promise<{ id: string; slotId: string }> };

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id, slotId } = await context.params;
    const input = campaignSlotUpdateSchema.parse(await request.json());
    const slot = await updateCampaignSlotTime({
      userId: user.id,
      campaignId: id,
      slotId,
      ...input,
    });
    return { slot };
  });
}

export async function DELETE(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id, slotId } = await context.params;
    return deleteCampaignSlot({ userId: user.id, campaignId: id, slotId });
  });
}
