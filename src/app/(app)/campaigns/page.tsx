import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/current-user";
import { getCampaigns } from "@/lib/data/lists";
import { formatDate } from "@/lib/format/date";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { StatusBadge } from "@/components/app/status-badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";

export default async function CampaignsPage() {
  const user = await requireUser();
  const campaigns = await getCampaigns(user.id);
  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Plan a purpose-led posting cadence, organise campaign drafts, and control when approved posts enter the queue."
        actions={<ButtonLink href="/campaigns/new" variant="primary"><Plus className="h-4 w-4" />New campaign</ButtonLink>}
      />
      {campaigns.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {campaigns.map((campaign) => {
            const filled = campaign.slots.filter((slot) => slot.draftPostId).length;
            return (
              <Link key={campaign.id} href={`/campaigns/${campaign.id}`} className="group">
                <Card className="h-full transition group-hover:border-zinc-300 group-hover:shadow-md">
                  <CardBody>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-semibold text-zinc-950">{campaign.name}</h2>
                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-600">{campaign.purpose}</p>
                      </div>
                      <StatusBadge status={campaign.status} />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                      <span>{formatDate(campaign.startsOn)} – {formatDate(campaign.endsOn)}</span>
                      <span>{campaign.postsPerWeek}/week</span>
                      <span>{filled}/{campaign.slots.length} slots filled</span>
                      <span>{campaign._count.inputs} inputs</span>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No campaigns yet"
          description="Create a campaign to turn a purpose and posting rate into an editable schedule."
          action={<ButtonLink href="/campaigns/new" variant="primary">Create campaign</ButtonLink>}
        />
      )}
    </>
  );
}
