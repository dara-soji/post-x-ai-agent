import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { getDraft } from "@/lib/data/lists";
import { prisma } from "@/lib/db";
import { dateOnly } from "@/lib/campaigns/slots";
import { formatDateTime, formatDateTimeLocal } from "@/lib/format/date";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { DraftWorkbench } from "@/components/forms/draft-workbench";
import { ThreadWorkbench } from "@/components/forms/thread-workbench";

type PageParams = { params: Promise<{ id: string }> };

export default async function DraftDetailPage({ params }: PageParams) {
  const user = await requireUser();
  const { id } = await params;
  const draft = await getDraft(user.id, id).catch(() => null);
  if (!draft) notFound();
  const campaigns = await prisma.campaign.findMany({
    where: { userId: user.id, status: { notIn: ["ARCHIVED", "COMPLETED"] } },
    include: { slots: { include: { scheduledPost: true }, orderBy: { plannedAt: "asc" } } },
    orderBy: [{ startsOn: "asc" }, { createdAt: "desc" }],
  });

  const threadPosts = draft.threadParts.map((part) => part.body);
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

  return (
    <>
      <PageHeader
        title="Draft Detail"
        description="Edit, rewrite, approve, score, schedule, or publish this X draft."
        actions={<ButtonLink href="/drafts">Back to drafts</ButtonLink>}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {draft.postType === "thread" && threadPosts.length ? (
          <ThreadWorkbench draft={{
            id: draft.id,
            parts: threadPosts,
            ...publishDraft,
          }} campaigns={publishCampaigns} />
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
          />
        )}

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Draft Metadata</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-500">Status</span>
                <StatusBadge status={draft.status} />
              </div>
              <Info label="Type" value={draft.postType} />
              <Info label="Tone" value={draft.tone || "Not set"} />
              <Info label="Audience" value={draft.suggestedAudience || "Not set"} />
              <Info label="Pillar" value={draft.contentPillar || "Not set"} />
              <Info label="Characters" value={String(draft.characterCount)} />
              <Info label="Confidence" value={`${Math.round(draft.confidenceScore * 100)}%`} />
              <Info label="Updated" value={formatDateTime(draft.updatedAt)} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Agent Reasoning</CardTitle>
            </CardHeader>
            <CardBody>
              <p className="text-sm leading-6 text-zinc-600">
                {draft.reasoningSummary || "No reasoning summary stored for this draft."}
              </p>
            </CardBody>
          </Card>

          {threadPosts.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Thread Posts</CardTitle>
              </CardHeader>
              <CardBody className="space-y-3">
                {threadPosts.map((post, index) => (
                  <div key={`${post}-${index}`} className="rounded-md border border-zinc-200 p-3">
                    <p className="mb-1 text-xs font-medium text-zinc-500">Post {index + 1}</p>
                    <p className="text-sm leading-6 text-zinc-700">{post}</p>
                  </div>
                ))}
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Quality Scores</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              {draft.qualityScores.length ? (
                draft.qualityScores.map((score) => (
                  <div key={score.id} className="rounded-md border border-zinc-200 p-3">
                    <p className="text-sm font-semibold text-zinc-950">{score.score}/10</p>
                    <p className="mt-1 text-sm leading-6 text-zinc-600">{score.summary}</p>
                    {score.suggestions.length ? (
                      <p className="mt-2 text-xs text-zinc-500">Suggestions: {score.suggestions.join(", ")}</p>
                    ) : null}
                    {score.risks.length ? <p className="mt-1 text-xs text-rose-600">Risks: {score.risks.join(", ")}</p> : null}
                  </div>
                ))
              ) : (
                <p className="text-sm leading-6 text-zinc-500">No quality scores yet. Run Score before approval or scheduling.</p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 first:border-t-0 first:pt-0">
      <span className="text-zinc-500">{label}</span>
      <span className="text-right font-medium text-zinc-900">{value}</span>
    </div>
  );
}
