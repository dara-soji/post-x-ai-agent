/* eslint-disable @next/next/no-img-element */
import { requireUser } from "@/lib/auth/current-user";
import { getInbox } from "@/lib/data/lists";
import { formatDateTime } from "@/lib/format/date";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { InputActions } from "@/components/forms/input-actions";

export default async function InboxPage() {
  const user = await requireUser();
  const inputs = await getInbox(user.id);

  return (
    <>
      <PageHeader
        title="Input Inbox"
        description="Raw ideas and assets ready for summarising, drafting, and planning."
        actions={<ButtonLink href="/inbox/new" variant="primary">Add input</ButtonLink>}
      />

      {inputs.length ? (
        <div className="grid gap-4">
          {inputs.map((input) => (
            <Card key={input.id}>
              <CardBody>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-950">{input.title}</h2>
                      <StatusBadge status={input.status} />
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                        {input.sourceType}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-600">
                      {input.aiExtractionSummary || input.description || input.rawText || input.linkUrl || "No notes added."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-500">
                      <span>{formatDateTime(input.createdAt)}</span>
                      {input.contentPillar ? <span>· {input.contentPillar}</span> : null}
                      {input.campaign ? <span>· {input.campaign.name}</span> : null}
                      {input.tags.map((tag) => (
                        <span key={tag} className="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-600">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <InputActions inputId={input.id} latestCompositionId={input.compositions[0]?.id} />
                  </div>

                  {input.mediaAssets.length ? (
                    <div className="grid w-full max-w-sm grid-cols-2 gap-2">
                      {input.mediaAssets.slice(0, 4).map((asset) => (
                        <div key={asset.id} className="aspect-video overflow-hidden rounded-md border border-zinc-200 bg-zinc-100">
                          {asset.mimeType.startsWith("image/") ? (
                            <img
                              src={`/api/media/${asset.id}/file`}
                              alt={asset.fileName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <video src={`/api/media/${asset.id}/file`} className="h-full w-full object-cover" controls />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No inputs yet"
          description="Add raw notes, a link, a screenshot, or a media file and let the agent turn it into X-ready drafts."
          action={<ButtonLink href="/inbox/new" variant="primary">Create first input</ButtonLink>}
        />
      )}
    </>
  );
}
