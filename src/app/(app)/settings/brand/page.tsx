import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { PageHeader } from "@/components/app/page-header";
import { BrandForm } from "@/components/forms/brand-form";

export default async function BrandSettingsPage() {
  const user = await requireUser();
  const profile = await prisma.brandProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      brandName: user.name || "PostPilot Creator",
      targetAudience: "Creators and builders",
      mainNiche: "creator business",
      contentPillars: ["Education", "Story", "Community"],
    },
  });

  return (
    <>
      <PageHeader
        title="Brand Voice Settings"
        description="The Content Strategist Agent uses these preferences when generating, rewriting, planning, and scoring posts."
      />
      <BrandForm profile={profile} />
    </>
  );
}
