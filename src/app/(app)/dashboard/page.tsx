import { AlertTriangle, CalendarClock, FileText, Inbox, Sparkles, UploadCloud } from "lucide-react";
import { requireUser } from "@/lib/auth/current-user";
import { getDashboardData } from "@/lib/data/dashboard";
import { formatDateTime } from "@/lib/format/date";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/app/status-badge";
import { PageHeader } from "@/components/app/page-header";
import { MetricCard } from "@/components/app/metric-card";
import { EmptyState } from "@/components/app/empty-state";

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData(user.id);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="See what needs review, what is queued for X, and where the content plan has gaps."
        actions={
          <>
            <ButtonLink href="/inbox/new" variant="primary">
              <Sparkles className="h-4 w-4" />
              Create from idea
            </ButtonLink>
            <ButtonLink href="/inbox/new">
              <UploadCloud className="h-4 w-4" />
              Upload media
            </ButtonLink>
            <ButtonLink href="/trends">Generate from trend</ButtonLink>
            <ButtonLink href="/campaigns">Plan a campaign</ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Today"
          value={data.todaysScheduled.length}
          detail="Posts scheduled for the current day."
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <MetricCard
          label="Pending"
          value={data.pendingDrafts.length}
          detail="Drafts waiting on review or edits."
          icon={<FileText className="h-5 w-5" />}
        />
        <MetricCard
          label="Approved"
          value={data.approvedScheduled.length}
          detail="Approved posts currently queued."
          icon={<Inbox className="h-5 w-5" />}
        />
        <MetricCard
          label="Failed"
          value={data.failedPosts.length}
          detail="Publishing failures that need attention."
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Today’s Scheduled Posts</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {data.todaysScheduled.length ? (
              data.todaysScheduled.map((post) => (
                <div key={post.id} className="rounded-md border border-zinc-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-950">{formatDateTime(post.scheduledAt)}</p>
                    <StatusBadge status={post.status} />
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-600">{post.draftPost.body}</p>
                </div>
              ))
            ) : (
              <EmptyState
                title="No posts scheduled today"
                description="Approve a draft and schedule it, or assign it to a campaign slot."
                action={<ButtonLink href="/drafts">Review drafts</ButtonLink>}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Campaign Preview</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {data.latestCampaign?.slots.length ? (
              data.latestCampaign.slots.map((slot) => (
                <div key={slot.id} className="rounded-md bg-zinc-50 p-3">
                  <p className="text-xs font-medium text-zinc-500">{formatDateTime(slot.plannedAt)}</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-950">{data.latestCampaign?.name}</p>
                  <p className="mt-1 line-clamp-2 text-sm leading-5 text-zinc-600">
                    {slot.draftPost?.body || slot.ideaTitle || "Open campaign slot"}
                  </p>
                </div>
              ))
            ) : (
              <EmptyState
                title="No plan yet"
                description="Create a campaign from a purpose, date range, and posting cadence."
                action={<ButtonLink href="/campaigns">Open campaigns</ButtonLink>}
              />
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Drafts Needing Review</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {data.pendingDrafts.length ? (
              data.pendingDrafts.map((draft) => (
                <a
                  key={draft.id}
                  href={`/drafts/${draft.id}`}
                  className="block rounded-md border border-zinc-200 p-4 transition hover:border-zinc-300 hover:bg-zinc-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={draft.status} />
                    <span className="text-xs text-zinc-500">{draft.characterCount} chars</span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-700">{draft.body}</p>
                </a>
              ))
            ) : (
              <EmptyState title="Review queue is clear" description="New AI generations will land here before they are approved." />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Inputs</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {data.recentInputs.length ? (
              data.recentInputs.map((input) => (
                <div key={input.id} className="rounded-md border border-zinc-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-950">{input.title}</p>
                    <StatusBadge status={input.status} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-600">
                    {input.aiExtractionSummary || input.description || input.rawText || "No summary yet."}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    {input.mediaAssets.length} media assets · {input.drafts.length} drafts
                  </p>
                </div>
              ))
            ) : (
              <EmptyState
                title="Inbox is empty"
                description="Capture a text idea, note, link, screenshot, image, or video to start generating."
                action={<ButtonLink href="/inbox/new">Add input</ButtonLink>}
              />
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
