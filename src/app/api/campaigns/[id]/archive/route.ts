import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { pauseCampaign } from "@/lib/campaigns/scheduling";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    await pauseCampaign(id, user.id);
    await prisma.campaign.update({ where: { id }, data: { status: "ARCHIVED" } });
    return { ok: true };
  });
}
