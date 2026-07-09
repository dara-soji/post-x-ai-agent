import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";
import { dateOnly } from "@/lib/campaigns/slots";
import { formatDate } from "@/lib/format/date";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { CampaignStatusActions } from "@/components/forms/campaign-status-actions";
import { CampaignForm } from "@/components/forms/campaign-form";
import { CampaignBoard } from "@/components/campaigns/campaign-board";

type PageParams = { params: Promise<{ id: string }> };

export default async function CampaignPage({ params }: PageParams) {
  const user = await requireUser();
  const { id } = await params;
  const campaign = await prisma.campaign.findFirst({
    where: { id, userId: user.id },
    include: {
      slots: { include: { draftPost: true, scheduledPost: true }, orderBy: { plannedAt: "asc" } },
      drafts: { orderBy: { updatedAt: "desc" } },
    },
  });
  if (!campaign) notFound();
  const assigned = new Set(campaign.slots.map((slot) => slot.draftPostId).filter(Boolean));
  const backlog = await prisma.draftPost.findMany({
    where: {
      userId: user.id,
      id: { notIn: [...assigned].filter((id): id is string => Boolean(id)) },
      campaignSlot: null,
      status: { notIn: ["SCHEDULED", "POSTED"] },
    },
    orderBy: { updatedAt: "desc" },
  });
  const today = dateOnly(new Date(), campaign.timezone);
  const start = dateOnly(campaign.startsOn, campaign.timezone);
  const end = dateOnly(campaign.endsOn, campaign.timezone);
  const initialDay = today >= start && today <= end ? today : start;

  return (
    <>
      <PageHeader
        title={campaign.name}
        description={`${campaign.purpose} · ${formatDate(campaign.startsOn)}–${formatDate(campaign.endsOn)} · ${campaign.postsPerWeek} posts/week · ${campaign.timezone}`}
        actions={<><StatusBadge status={campaign.status} /><CampaignStatusActions campaignId={campaign.id} status={campaign.status} /></>}
      />
      <CampaignBoard
        campaignId={campaign.id}
        timezone={campaign.timezone}
        initialDay={initialDay}
        startsOn={start}
        endsOn={end}
        defaultPostTime={campaign.defaultPostTime}
        slots={campaign.slots}
        backlog={backlog}
      />
      <div className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-zinc-950">Campaign settings</h2>
        <CampaignForm initial={{
          id: campaign.id,
          name: campaign.name,
          purpose: campaign.purpose,
          startsOn: start,
          endsOn: end,
          postsPerWeek: campaign.postsPerWeek,
          postingDays: campaign.postingDays,
          defaultPostTime: campaign.defaultPostTime,
          timezone: campaign.timezone,
        }} />
      </div>
    </>
  );
}
