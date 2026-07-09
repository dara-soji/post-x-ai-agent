import argon2 from "argon2";
import { prisma } from "./client";

async function main() {
  const email = "demo@postpilot.local";
  const passwordHash = await argon2.hash("postpilot");

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: {
      email,
      name: "Demo Creator",
      passwordHash,
      brandProfile: {
        create: {
          brandName: "PostPilot X Demo",
          bio: "A creator building in public and teaching what works.",
          targetAudience: "Founders, creators, and technical builders",
          mainNiche: "creator business",
          secondaryNiches: ["AI", "writing", "productivity"],
          contentPillars: ["Build in public", "AI workflows", "Creator strategy"],
          tone: "WARM",
        },
      },
    },
  });

  await prisma.aIProviderConfig.upsert({
    where: { userId_providerMode: { userId: user.id, providerMode: "MOCK" } },
    update: { isDefault: true, status: "connected" },
    create: {
      userId: user.id,
      providerMode: "MOCK",
      label: "Mock provider",
      isDefault: true,
      status: "connected",
    },
  });

  console.log(`Seeded ${email} with password "postpilot"`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
