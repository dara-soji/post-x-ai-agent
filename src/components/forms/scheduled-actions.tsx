"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ScheduledActions({
  scheduledPostId,
  status,
}: {
  scheduledPostId: string;
  status: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: "cancel" | "retry") {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/scheduled-posts/${scheduledPostId}/${action}`, { method: "POST" });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || "Action failed");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "SCHEDULED" || status === "POSTING" ? (
        <Button size="sm" disabled={isPending} onClick={() => run("cancel")}>
          <XCircle className="h-3.5 w-3.5" />
          Cancel
        </Button>
      ) : null}
      {status === "FAILED" ? (
        <Button size="sm" variant="primary" disabled={isPending} onClick={() => run("retry")}>
          <RotateCcw className="h-3.5 w-3.5" />
          Retry
        </Button>
      ) : null}
      {message ? <span className="text-xs text-rose-600">{message}</span> : null}
    </div>
  );
}
