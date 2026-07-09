import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { campaignSchema } from "@/lib/validation/api";
import { createCampaign } from "@/lib/campaigns/service";

export async function GET() {
  return withApiUser(async (user) => ({
    campaigns: await prisma.campaign.findMany({
      where: { userId: user.id },
      include: { _count: { select: { inputs: true, drafts: true, slots: true } } },
      orderBy: [{ status: "asc" }, { startsOn: "asc" }],
    }),
  }));
}

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = campaignSchema.parse(await request.json());
    return { campaign: await createCampaign(user.id, body) };
  });
}
