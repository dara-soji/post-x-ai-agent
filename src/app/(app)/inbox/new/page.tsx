import { NewInputForm } from "@/components/forms/new-input-form";
import { PageHeader } from "@/components/app/page-header";
import { requireUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";

export default async function NewInputPage() {
  const user = await requireUser();
  const campaigns = await prisma.campaign.findMany({
    where: {
      userId: user.id,
      status: { in: ["DRAFT", "ACTIVE", "PAUSED"] },
      endsOn: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    },
    select: { id: true, name: true, status: true },
    orderBy: [{ status: "asc" }, { startsOn: "asc" }],
  });
  return (
    <>
      <PageHeader
        title="New Input"
        description="Capture raw material for the Content Strategist Agent: notes, drafts, links, screenshots, images, and videos."
      />
      <NewInputForm campaigns={campaigns} />
    </>
  );
}
