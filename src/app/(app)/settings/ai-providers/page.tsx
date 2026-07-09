import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { formatDateTime } from "@/lib/format/date";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge, labelize } from "@/components/app/status-badge";
import { AIProviderForm } from "@/components/forms/ai-provider-form";

export default async function AIProvidersPage() {
  const user = await requireUser();
  const providers = await prisma.aIProviderConfig.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });

  return (
    <>
      <PageHeader
        title="AI Provider Settings"
        description="Choose OpenAI, Claude, mock mode, or the documented Codex OAuth shell. Raw API keys are encrypted and never displayed."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <AIProviderForm />

        <Card>
          <CardHeader>
            <CardTitle>Configured Providers</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {providers.length ? (
              providers.map((provider) => (
                <div key={provider.id} className="rounded-md border border-zinc-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-950">{provider.label}</p>
                    <StatusBadge status={provider.status} />
                  </div>
                  <div className="mt-2 grid gap-1 text-sm text-zinc-600">
                    <p>Mode: {labelize(provider.providerMode)}</p>
                    <p>Model: {provider.model || "Default"}</p>
                    <p>Secret stored: {provider.encryptedApiKey ? "Yes" : "No"}</p>
                    <p>Default: {provider.isDefault ? "Yes" : "No"}</p>
                    <p>Last tested: {provider.lastTestedAt ? formatDateTime(provider.lastTestedAt) : "Not tested"}</p>
                  </div>
                  {provider.lastError ? <p className="mt-2 text-sm text-amber-700">{provider.lastError}</p> : null}
                </div>
              ))
            ) : (
              <p className="text-sm leading-6 text-zinc-500">
                No provider saved yet. The app falls back to environment variables or mock mode for local development.
              </p>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
