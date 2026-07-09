"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InputActions({ inputId, latestCompositionId }: { inputId: string; latestCompositionId?: string }) {
  const router = useRouter();
  const [isGenerating, startGenerating] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function generate() {
    setMessage(null);
    startGenerating(async () => {
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentInputId: inputId }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || "Generation failed");
        return;
      }
      const result = await response.json();
      router.push(result.composition?.id ? `/compose/${result.composition.id}` : "/inbox");
      router.refresh();
    });
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {latestCompositionId ? (
        <Button size="sm" variant="primary" disabled={isGenerating} onClick={() => router.push(`/compose/${latestCompositionId}`)}>
          Resume composition
        </Button>
      ) : null}
      <Button size="sm" variant={latestCompositionId ? "secondary" : "primary"} disabled={isGenerating} onClick={generate}>
        {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        {latestCompositionId ? "New version" : "Generate"}
      </Button>
      {message ? <span className="text-xs text-rose-600">{message}</span> : null}
    </div>
  );
}
