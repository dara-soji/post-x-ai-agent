import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { campaignUpdateSchema } from "@/lib/validation/api";
import { updateCampaign } from "@/lib/campaigns/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    return {
      campaign: await prisma.campaign.findFirstOrThrow({
        where: { id, userId: user.id },
        include: {
          slots: { include: { draftPost: true, scheduledPost: true }, orderBy: { plannedAt: "asc" } },
          drafts: { orderBy: { updatedAt: "desc" } },
        },
      }),
    };
  });
}

export async function PATCH(request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const body = campaignUpdateSchema.parse(await request.json());
    return { campaign: await updateCampaign(user.id, id, body) };
  });
}

export async function DELETE(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const campaign = await prisma.campaign.findFirstOrThrow({ where: { id, userId: user.id } });
    if (campaign.status === "ACTIVE") throw new Error("Pause the campaign before deleting it.");
    await prisma.campaign.delete({ where: { id: campaign.id } });
    return { ok: true };
  });
}
