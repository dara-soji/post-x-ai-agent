import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { formatDateTime } from "@/lib/format/date";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { XIntegrationActions } from "@/components/forms/x-integration-actions";

export default async function IntegrationsPage() {
  const user = await requireUser();
  const account = await prisma.socialAccount.findUnique({
    where: { userId_platform: { userId: user.id, platform: "X" } },
  });
  const connected = account?.status === "connected";
  const mockPosting = process.env.X_MOCK_POSTING === "true";
  const configuredScopes = process.env.X_OAUTH_SCOPES || "tweet.read tweet.write users.read";

  return (
    <>
      <PageHeader
        title="Integrations"
        description="Connect X for user-context posting. Local mock posting can be used while developing without production credentials."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <Card>
          <CardHeader>
            <CardTitle>X / Twitter</CardTitle>
          </CardHeader>
          <CardBody className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={account?.status || (mockPosting ? "connected" : "disconnected")} />
              {mockPosting ? (
                <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                  Mock posting enabled
                </span>
              ) : null}
            </div>
            <div className="grid gap-2 text-sm text-zinc-600">
              <p>Handle: {account?.handle || (mockPosting ? "@mock-postpilot" : "Not connected")}</p>
              <p>Connected: {account?.connectedAt ? formatDateTime(account.connectedAt) : "Never"}</p>
              <p>Token expires: {account?.tokenExpiresAt ? formatDateTime(account.tokenExpiresAt) : "Not available"}</p>
              <p>Scopes: {account?.scopes.length ? account.scopes.join(", ") : configuredScopes.split(/\s+/).join(", ")}</p>
            </div>
            <XIntegrationActions connected={connected} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Production Notes</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3 text-sm leading-6 text-zinc-600">
            <p>
              PostPilot X schedules in its own database and worker because normal X API v2 tweet
              creation does not provide a general self-serve scheduled tweet field.
            </p>
            <p>
              Text posting uses OAuth user-context auth. Image upload is behind a media adapter;
              video upload is documented and disabled until the connected account tier is verified.
            </p>
            <p>
              Quote-post ideas are generated as copy suggestions. Direct quote-post posting remains
              disabled unless the account has the required X API access.
            </p>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
