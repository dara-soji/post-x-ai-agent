import { contentInputSchema } from "@/lib/validation/api";
import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";

export async function GET() {
  return withApiUser(async (user) => ({
    inputs: await prisma.contentInput.findMany({
      where: { userId: user.id },
      include: {
        mediaAssets: true,
        drafts: true,
        campaign: true,
        compositions: { orderBy: { version: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    }),
  }));
}

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = contentInputSchema.parse(await request.json());
    if (body.campaignId) {
      await prisma.campaign.findFirstOrThrow({ where: { id: body.campaignId, userId: user.id } });
    }
    const input = await prisma.contentInput.create({
      data: {
        userId: user.id,
        title: body.title,
        description: body.description,
        rawText: body.rawText,
        sourceType: body.sourceType,
        linkUrl: body.linkUrl || null,
        tags: body.tags,
        campaignId: body.campaignId || null,
        contentPillar: body.contentPillar || null,
      },
    });
    return { input };
  });
}
