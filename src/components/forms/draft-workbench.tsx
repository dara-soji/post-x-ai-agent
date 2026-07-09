"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { PublishOptionsPanel, type PublishCampaignOption, type PublishOptionsDraft } from "@/components/forms/publish-options-panel";

const rewriteActions = [
  ["Improve hook", "Improve the hook while keeping the core meaning."],
  ["Make shorter", "Make this shorter and tighter for X."],
  ["Make stronger", "Make this more specific, confident, and memorable."],
  ["More conversational", "Make this sound more natural and conversational."],
  ["Add CTA", "Add a clear but not pushy call to action."],
  ["Remove hashtags", "Remove hashtags and make the copy stand on its own."],
] as const;

export function DraftWorkbench({
  draft,
  campaigns,
  nextHref,
}: {
  draft: {
    id: string;
    body: string;
    characterCount: number;
    contentInputId?: string | null;
  } & PublishOptionsDraft;
  campaigns: PublishCampaignOption[];
  nextHref?: string | null;
}) {
  const router = useRouter();
  const [body, setBody] = useState(draft.body);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dirty = body !== draft.body;

  function runRequest(
    endpoint: string,
    payload: Record<string, unknown>,
    options?: { method?: string; updateBody?: boolean; navigate?: string },
  ) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(endpoint, {
        method: options?.method || "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "Action failed");
        return;
      }
      if (options?.updateBody && result?.draft?.body) setBody(result.draft.body);
      if (options?.navigate) {
        router.push(options.navigate);
        router.refresh();
        return;
      }
      router.refresh();
      setMessage("Saved.");
    });
  }

  function saveDraft() {
    runRequest(`/api/drafts/${draft.id}`, { body }, { method: "PATCH" });
  }

  function generateThread() {
    if (!draft.contentInputId) {
      setMessage("This draft is not linked to an input.");
      return;
    }
    runRequest("/api/ai/thread", { contentInputId: draft.contentInputId }, { navigate: "/drafts" });
  }

  return (
    <div className="ui-card motion-pop grid gap-5 p-5">
      <Field label="Editable draft body" hint={`${body.length} characters. X posts should stay under 280 unless this becomes a thread.`}>
        <Textarea value={body} onChange={(event) => setBody(event.target.value)} rows={12} />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" disabled={isPending} onClick={saveDraft}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Save edit
        </Button>
        <Button type="button" disabled={isPending} onClick={() => runRequest("/api/ai/score", { draftPostId: draft.id })}>
          <Sparkles className="h-4 w-4" />
          Score
        </Button>
        <Button type="button" variant="danger" disabled={isPending} onClick={() => runRequest(`/api/drafts/${draft.id}`, { body }, { method: "DELETE", navigate: "/drafts" })}>
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </div>

      <div className="grid gap-3 rounded-md border border-zinc-200 bg-zinc-50/80 p-4">
        <p className="text-sm font-semibold text-zinc-950">AI rewrite commands</p>
        <div className="flex flex-wrap gap-2">
          {rewriteActions.map(([label, instruction]) => (
            <Button
              key={label}
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => runRequest("/api/ai/rewrite", { draftPostId: draft.id, instruction }, { updateBody: true })}
            >
              {label}
            </Button>
          ))}
          <Button type="button" size="sm" disabled={isPending} onClick={generateThread}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            Turn into thread
          </Button>
        </div>
      </div>

      <PublishOptionsPanel
        draft={draft}
        campaigns={campaigns}
        disabled={dirty}
        disabledReason="Save this edit before choosing a publish option."
        nextHref={nextHref}
      />

      {message ? <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700" aria-live="polite">{message}</p> : null}
    </div>
  );
}
