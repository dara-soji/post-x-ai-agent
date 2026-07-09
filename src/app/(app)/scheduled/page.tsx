import { requireUser } from "@/lib/auth/current-user";
import { getScheduled } from "@/lib/data/lists";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { ScheduledBoard } from "@/components/campaigns/scheduled-board";

export default async function ScheduledPage() {
  const user = await requireUser();
  const scheduledPosts = await getScheduled(user.id);

  return (
    <>
      <PageHeader
        title="Scheduled Posts"
        description="All campaign and standalone schedules. Drag future cards between days or weeks to reschedule them."
        actions={<ButtonLink href="/drafts" variant="primary">Review drafts</ButtonLink>}
      />

      {scheduledPosts.length ? (
        <ScheduledBoard initialPosts={scheduledPosts} />
      ) : (
        <EmptyState
          title="No scheduled posts"
          description="Approve a draft and pick a date and time. Redis/BullMQ handles delayed publishing in the worker process."
          action={<ButtonLink href="/drafts" variant="primary">Open drafts</ButtonLink>}
        />
      )}
    </>
  );
}
