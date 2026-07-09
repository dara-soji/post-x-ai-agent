import Link from "next/link";
import { requireUser } from "@/lib/auth/current-user";
import { getDrafts } from "@/lib/data/lists";
import { formatDateTime } from "@/lib/format/date";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";

export default async function DraftsPage() {
  const user = await requireUser();
  const drafts = await getDrafts(user.id);

  return (
    <>
      <PageHeader
        title="Drafts"
        description="Review generated options, edit copy, score quality, approve, or schedule."
        actions={<ButtonLink href="/inbox/new" variant="primary">Create draft</ButtonLink>}
      />

      {drafts.length ? (
        <div className="grid gap-4">
          {drafts.map((draft) => (
            <Link key={draft.id} href={`/drafts/${draft.id}`}>
              <Card className="transition hover:border-zinc-300 hover:bg-zinc-50">
                <CardBody>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={draft.status} />
                      <span className="text-xs text-zinc-500">{draft.postType}</span>
                      {draft.contentPillar ? <span className="text-xs text-zinc-500">{draft.contentPillar}</span> : null}
                    </div>
                    <span className="text-xs text-zinc-500">{formatDateTime(draft.updatedAt)}</span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-zinc-700">{draft.body}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-zinc-500">
                    <span>{draft.characterCount} chars</span>
                    <span>{Math.round(draft.confidenceScore * 100)}% confidence</span>
                    {draft.qualityScores[0] ? <span>Quality {draft.qualityScores[0].score}/10</span> : null}
                  </div>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No drafts yet"
          description="Create an input and ask the Content Strategist Agent to generate X-ready options."
          action={<ButtonLink href="/inbox/new" variant="primary">Create from idea</ButtonLink>}
        />
      )}
    </>
  );
}
