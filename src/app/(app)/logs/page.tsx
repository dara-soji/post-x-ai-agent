import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { formatDateTime } from "@/lib/format/date";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";

const levelTone = {
  info: "emerald",
  warn: "amber",
  error: "rose",
} as const;

export default async function LogsPage() {
  const user = await requireUser();
  const logs = await prisma.jobLog.findMany({
    where: { userId: user.id },
    include: { scheduledPost: { include: { draftPost: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <>
      <PageHeader
        title="Logs / Job History"
        description="Scheduler, worker, and publishing events. Secrets are redacted before storage or display."
      />

      {logs.length ? (
        <div className="grid gap-3">
          {logs.map((log) => (
            <Card key={log.id}>
              <CardBody className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={levelTone[log.level as keyof typeof levelTone] || "zinc"}>{log.level}</Badge>
                    <p className="text-sm font-semibold text-zinc-950">{log.message}</p>
                  </div>
                  <span className="text-xs text-zinc-500">{formatDateTime(log.createdAt)}</span>
                </div>
                {log.scheduledPost?.draftPost ? (
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-600">
                    {log.scheduledPost.draftPost.body}
                  </p>
                ) : null}
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No logs yet"
          description="Scheduling, publishing, retries, and integration failures will appear here."
        />
      )}
    </>
  );
}
