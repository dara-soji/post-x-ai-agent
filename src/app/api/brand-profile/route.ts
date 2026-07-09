import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { brandProfileSchema } from "@/lib/validation/api";

export async function GET() {
  return withApiUser(async (user) => ({
    brandProfile: await prisma.brandProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        brandName: user.name || "PostPilot Creator",
        targetAudience: "Creators and builders",
        mainNiche: "creator business",
        contentPillars: ["Education", "Story", "Community"],
      },
    }),
  }));
}

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = brandProfileSchema.parse(await request.json());
    const brandProfile = await prisma.brandProfile.upsert({
      where: { userId: user.id },
      update: body,
      create: { userId: user.id, ...body },
    });
    return { brandProfile };
  });
}
