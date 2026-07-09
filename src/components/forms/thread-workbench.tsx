"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Scissors, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { PublishOptionsPanel, type PublishCampaignOption, type PublishOptionsDraft } from "@/components/forms/publish-options-panel";

export function ThreadWorkbench({
  draft,
  campaigns,
  nextHref,
}: {
  draft: {
    id: string;
    parts: string[];
  } & PublishOptionsDraft;
  campaigns: PublishCampaignOption[];
  nextHref?: string | null;
}) {
  const router = useRouter();
  const [parts, setParts] = useState(draft.parts);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dirty = JSON.stringify(parts) !== JSON.stringify(draft.parts);

  function request(endpoint: string, payload: Record<string, unknown>, method = "POST", navigate?: string) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "Action failed");
        return;
      }
      if (navigate) router.push(navigate);
      router.refresh();
      setMessage("Saved.");
    });
  }

  function save() {
    request(`/api/drafts/${draft.id}/thread`, { parts }, "PATCH");
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= parts.length) return;
    setParts((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  const valid = parts.length >= 2 && parts.every((part) => [...part].length <= 280 && part.trim());
  return (
    <div className="ui-card motion-pop grid gap-5 p-5">
      <div>
        <h2 className="text-sm font-semibold text-zinc-950">Thread parts</h2>
        <p className="mt-1 text-xs text-zinc-500">Each part publishes as a reply to the previous post.</p>
      </div>
      <div className="grid gap-4">
        {parts.map((part, index) => (
          <ThreadPartEditor
            key={index}
            index={index}
            body={part}
            total={parts.length}
            onChange={(body) => setParts((current) => current.map((value, partIndex) => partIndex === index ? body : value))}
            onMove={(direction) => move(index, direction)}
            onDelete={() => parts.length > 2 && setParts((current) => current.filter((_, partIndex) => partIndex !== index))}
            onSplit={(offset) => {
              if (offset <= 0 || offset >= part.length) return;
              setParts((current) => [
                ...current.slice(0, index),
                part.slice(0, offset).trim(),
                part.slice(offset).trim(),
                ...current.slice(index + 1),
              ]);
            }}
            onMergeNext={() => {
              if (index >= parts.length - 1) return;
              setParts((current) => [
                ...current.slice(0, index),
                `${current[index].trim()}\n\n${current[index + 1].trim()}`,
                ...current.slice(index + 2),
              ]);
            }}
          />
        ))}
      </div>
      <Button size="sm" onClick={() => setParts((current) => [...current, "New thread part"])}><Plus className="h-3.5 w-3.5" />Add part</Button>
      {!valid ? <p className="text-sm text-rose-600" role="alert">Every thread part must contain text and stay within 280 characters.</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={isPending || !valid} onClick={save}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save thread
        </Button>
        <Button disabled={isPending || !valid || dirty} onClick={() => request("/api/ai/score", { draftPostId: draft.id })}>
          <Sparkles className="h-4 w-4" />Score
        </Button>
      </div>
      <PublishOptionsPanel
        draft={draft}
        campaigns={campaigns}
        disabled={!valid || dirty}
        disabledReason={dirty ? "Save thread edits before choosing a publish option." : "Every thread part must contain text and stay within 280 characters."}
        nextHref={nextHref}
      />
      {dirty ? <p className="text-xs text-amber-700">Save thread edits before approving, scoring, scheduling, or publishing.</p> : null}
      {message ? <p className="text-sm text-zinc-700" aria-live="polite">{message}</p> : null}
    </div>
  );
}

function ThreadPartEditor({
  index,
  body,
  total,
  onChange,
  onMove,
  onDelete,
  onSplit,
  onMergeNext,
}: {
  index: number;
  body: string;
  total: number;
  onChange: (body: string) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  onSplit: (offset: number) => void;
  onMergeNext: () => void;
}) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const count = [...body].length;
  return (
    <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3 transition hover:border-zinc-300">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">Post {index + 1}</span>
        <span className={count > 280 ? "text-xs text-rose-600" : "text-xs text-zinc-500"}>{count}/280</span>
      </div>
      <Textarea ref={textarea} value={body} rows={5} onChange={(event) => onChange(event.target.value)} />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
        <Button size="sm" disabled={index === total - 1} onClick={() => onMove(1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
        <Button size="sm" onClick={() => onSplit(textarea.current?.selectionStart || 0)}><Scissors className="h-3.5 w-3.5" />Split at cursor</Button>
        <Button size="sm" disabled={index === total - 1} onClick={onMergeNext}>Merge next</Button>
        <Button size="sm" variant="danger" disabled={total <= 2} onClick={onDelete}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}
