import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";
import { getDraft } from "@/lib/data/lists";
import { dateOnly } from "@/lib/campaigns/slots";
import { formatDateTimeLocal } from "@/lib/format/date";
import { PageHeader } from "@/components/app/page-header";
import { ButtonLink } from "@/components/ui/button";
import { DraftWorkbench } from "@/components/forms/draft-workbench";
import { ThreadWorkbench } from "@/components/forms/thread-workbench";

type ReviewPageProps = {
  searchParams: Promise<{ ids?: string; index?: string }>;
};

export default async function DraftReviewPage({ searchParams }: ReviewPageProps) {
  const user = await requireUser();
  const query = await searchParams;
  const ids = (query.ids || "").split(",").map((id) => id.trim()).filter(Boolean);
  if (!ids.length) redirect("/drafts");
  const index = Math.min(Math.max(Number(query.index || 0) || 0, 0), ids.length - 1);
  const draft = await getDraft(user.id, ids[index]).catch(() => null);
  if (!draft) redirect("/drafts");

  const campaigns = await prisma.campaign.findMany({
    where: { userId: user.id, status: { notIn: ["ARCHIVED", "COMPLETED"] } },
    include: { slots: { include: { scheduledPost: true }, orderBy: { plannedAt: "asc" } } },
    orderBy: [{ startsOn: "asc" }, { createdAt: "desc" }],
  });
  const campaignSlot = draft.campaignSlot;
  const currentSchedule = draft.scheduledPosts.find((post) =>
    ["SCHEDULED", "PAUSED", "POSTING"].includes(post.status),
  );
  const scheduleTimezone = campaignSlot?.campaign.timezone
    || currentSchedule?.timezone
    || Intl.DateTimeFormat().resolvedOptions().timeZone
    || "UTC";
  const scheduleValue = campaignSlot?.plannedAt || currentSchedule?.scheduledAt;
  const publishCampaigns = campaigns.map((campaign) => ({
    id: campaign.id,
    name: campaign.name,
    status: campaign.status,
    timezone: campaign.timezone,
    startsOn: dateOnly(campaign.startsOn, campaign.timezone),
    endsOn: dateOnly(campaign.endsOn, campaign.timezone),
    defaultPostTime: campaign.defaultPostTime,
    slots: campaign.slots.map((slot) => ({
      id: slot.id,
      plannedAt: slot.plannedAt.toISOString(),
      label: `${formatDateTimeLocal(slot.plannedAt, campaign.timezone).replace("T", " ")} · ${campaign.timezone}`,
      draftPostId: slot.draftPostId,
      locked: ["POSTING", "POSTED"].includes(slot.scheduledPost?.status || ""),
    })),
  }));
  const publishDraft = {
    status: draft.status,
    scheduledAt: scheduleValue ? formatDateTimeLocal(scheduleValue, scheduleTimezone) : "",
    scheduleTimezone,
    campaignManaged: Boolean(campaignSlot),
    campaignId: draft.campaignId,
    campaignSlot: campaignSlot ? {
      campaignId: campaignSlot.campaign.id,
      campaignName: campaignSlot.campaign.name,
      plannedAtLabel: `${formatDateTimeLocal(campaignSlot.plannedAt, campaignSlot.campaign.timezone).replace("T", " ")} · ${campaignSlot.campaign.timezone}`,
    } : null,
  };
  const nextHref = index < ids.length - 1
    ? `/drafts/review?ids=${encodeURIComponent(ids.join(","))}&index=${index + 1}`
    : "/drafts";

  return (
    <>
      <PageHeader
        title={`Review draft ${index + 1} of ${ids.length}`}
        description="Edit the draft, then choose where it should go: post now, schedule once, or add to a campaign."
        actions={<ButtonLink href="/drafts">Exit review</ButtonLink>}
      />
      {draft.postType === "thread" && draft.threadParts.length ? (
        <ThreadWorkbench
          draft={{
            id: draft.id,
            parts: draft.threadParts.map((part) => part.body),
            ...publishDraft,
          }}
          campaigns={publishCampaigns}
          nextHref={nextHref}
        />
      ) : (
        <DraftWorkbench
          draft={{
            id: draft.id,
            body: draft.body,
            characterCount: draft.characterCount,
            contentInputId: draft.contentInputId,
            ...publishDraft,
          }}
          campaigns={publishCampaigns}
          nextHref={nextHref}
        />
      )}
    </>
  );
}
