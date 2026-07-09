import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { formatDateTime } from "@/lib/format/date";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { TrendForm } from "@/components/forms/trend-form";

const recommendationTone = {
  POST: "emerald",
  NEEDS_EDIT: "amber",
  DO_NOT_POST: "rose",
} as const;

export default async function TrendsPage() {
  const user = await requireUser();
  const trends = await prisma.trendItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader
        title="Trends"
        description="Capture manual trend ideas or sync candidates from the connected X account, then generate on-brand drafts for review."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <TrendForm />

        <Card>
          <CardHeader>
            <CardTitle>Trend History</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {trends.length ? (
              trends.map((trend) => (
                <div key={trend.id} className="rounded-md border border-zinc-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-950">{trend.name}</p>
                    <Badge tone={recommendationTone[trend.recommendation]}>
                      {trend.recommendation.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {trend.source} · {formatDateTime(trend.createdAt)} · {Math.round(trend.relevanceScore * 100)}% relevance
                  </p>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">
                    {trend.suggestedAngle || trend.description || "No angle generated yet."}
                  </p>
                  {trend.riskWarning ? <p className="mt-2 text-sm text-rose-600">{trend.riskWarning}</p> : null}
                </div>
              ))
            ) : (
              <EmptyState
                title="No trends yet"
                description="Add a trend manually, generate an on-brand angle, and review the risk warning before approval."
              />
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
