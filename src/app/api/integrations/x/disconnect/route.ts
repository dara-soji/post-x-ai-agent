import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";

export async function POST() {
  return withApiUser(async (user) => {
    const account = await prisma.socialAccount.upsert({
      where: { userId_platform: { userId: user.id, platform: "X" } },
      update: {
        status: "disconnected",
        disconnectedAt: new Date(),
        encryptedAccessToken: null,
        encryptedRefreshToken: null,
      },
      create: {
        userId: user.id,
        platform: "X",
        status: "disconnected",
        disconnectedAt: new Date(),
      },
    });
    return { account };
  });
}
