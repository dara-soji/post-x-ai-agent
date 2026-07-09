"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RadioTower, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

type ApiErrorResponse = {
  error?: string;
  details?: {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  };
};

function formatErrorMessage(result: ApiErrorResponse | null, fallback: string) {
  const fieldErrors = result?.details?.fieldErrors
    ? Object.entries(result.details.fieldErrors)
        .flatMap(([field, messages]) => messages?.map((message) => `${field}: ${message}`) ?? [])
    : [];
  const formErrors = result?.details?.formErrors ?? [];
  const details = [...formErrors, ...fieldErrors];

  return details.length ? `${result?.error || fallback}: ${details.join("; ")}` : result?.error || fallback;
}

export function TrendForm() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData, generate: boolean) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(generate ? "/api/trends/generate" : "/api/trends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          source: formData.get("source"),
          description: formData.get("description"),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(formatErrorMessage(result, "Trend action failed"));
        return;
      }
      if (generate && result?.draft?.id) {
        router.push(`/drafts/${result.draft.id}`);
        router.refresh();
        return;
      }
      router.refresh();
      setMessage("Trend saved.");
    });
  }

  function syncFromX() {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch("/api/trends/sync-x", { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(formatErrorMessage(result, "X trend sync failed"));
        return;
      }
      router.refresh();
      setMessage(result?.message || "Synced X trends.");
    });
  }

  return (
    <form
      action={(formData) => onSubmit(formData, false)}
      className="ui-card motion-pop grid gap-4 p-5"
    >
      <Field label="Trend name">
        <Input name="name" required placeholder="Topic, hashtag, event, or conversation" />
      </Field>
      <Field label="Source">
        <Select name="source" defaultValue="manual">
          <option value="manual">Manual input</option>
          <option value="x-account">Connected X account</option>
          <option value="rss">RSS/news source</option>
          <option value="admin">Admin-entered</option>
        </Select>
      </Field>
      <Field label="Context">
        <Textarea name="description" rows={5} placeholder="What is happening, why it matters, and any sensitive context the agent should consider." />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RadioTower className="h-4 w-4" />}
          Save trend
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={isPending}
          onClick={(event) => onSubmit(new FormData(event.currentTarget.form || undefined), true)}
        >
          <Sparkles className="h-4 w-4" />
          Generate post
        </Button>
        <Button type="button" disabled={isPending} onClick={syncFromX}>
          <RefreshCw className="h-4 w-4" />
          Sync from X
        </Button>
      </div>
      {message ? <p className="text-sm text-zinc-600" aria-live="polite">{message}</p> : null}
    </form>
  );
}
