"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, Loader2, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CampaignStatusActions({ campaignId, status }: { campaignId: string; status: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const active = status === "ACTIVE";

  function change(action: "activate" | "pause" | "archive") {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/${action}`, { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "Campaign status could not be changed.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!["ARCHIVED", "COMPLETED"].includes(status) ? (
        <>
          <Button variant={active ? "secondary" : "primary"} disabled={isPending} onClick={() => change(active ? "pause" : "activate")}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {active ? "Pause campaign" : "Activate campaign"}
          </Button>
          <Button size="sm" disabled={isPending} onClick={() => change("archive")}>
            <Archive className="h-3.5 w-3.5" />Archive
          </Button>
        </>
      ) : null}
      {message ? <span className="text-sm text-rose-600">{message}</span> : null}
    </div>
  );
}
