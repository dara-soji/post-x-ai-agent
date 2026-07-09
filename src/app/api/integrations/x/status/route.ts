import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";

export async function GET() {
  return withApiUser(async (user) => {
    const account = await prisma.socialAccount.findUnique({
      where: { userId_platform: { userId: user.id, platform: "X" } },
      select: {
        platform: true,
        handle: true,
        status: true,
        connectedAt: true,
        disconnectedAt: true,
        tokenExpiresAt: true,
        scopes: true,
      },
    });
    return { account, mockPosting: process.env.X_MOCK_POSTING === "true" };
  });
}
