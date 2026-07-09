import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { trendSchema } from "@/lib/validation/api";

export async function GET() {
  return withApiUser(async (user) => ({
    trends: await prisma.trendItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  }));
}

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = trendSchema.parse(await request.json());
    const trend = await prisma.trendItem.create({
      data: {
        userId: user.id,
        name: body.name,
        source: body.source,
        description: body.description,
      },
    });
    return { trend };
  });
}
