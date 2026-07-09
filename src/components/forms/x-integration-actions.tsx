"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, PlugZap } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export function XIntegrationActions({ connected }: { connected: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function disconnect() {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch("/api/integrations/x/disconnect", { method: "POST" });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || "Disconnect failed");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ButtonLink href="/api/integrations/x/connect" variant="primary">
        <PlugZap className="h-4 w-4" />
        Connect X
      </ButtonLink>
      {connected ? (
        <Button type="button" disabled={isPending} onClick={disconnect}>
          <LogOut className="h-4 w-4" />
          Disconnect
        </Button>
      ) : null}
      {message ? <span className="text-sm text-rose-600">{message}</span> : null}
    </div>
  );
}
