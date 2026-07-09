"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Loader2, Merge, Plus, Save, Scissors, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type Block = {
  id: string;
  body: string;
  characterCount: number;
  currentDraft: { id: string; status: string } | null;
};

export function CompositionEditor({
  compositionId,
  contentInputId,
  version,
  initialBlocks,
  versions,
}: {
  compositionId: string;
  contentInputId: string;
  version: number;
  initialBlocks: Block[];
  versions: Array<{ id: string; version: number }>;
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState(initialBlocks);
  const [selected, setSelected] = useState<string[]>([]);
  const [requestedCount, setRequestedCount] = useState(initialBlocks.length || 3);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const serverBodies = useRef(new Map(initialBlocks.map((block) => [block.id, block.body])));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function request(endpoint: string, payload: Record<string, unknown>, method = "POST") {
    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error || "Action failed");
    return result;
  }

  function mutate(action: () => Promise<unknown>, success?: string) {
    setMessage(null);
    startTransition(async () => {
      try {
        await action();
        setSelected([]);
        router.refresh();
        if (success) setMessage(success);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Action failed");
      }
    });
  }

  function updateLocal(id: string, body: string) {
    setBlocks((current) => current.map((block) => (
      block.id === id ? { ...block, body, characterCount: [...body].length } : block
    )));
  }

  async function saveBody(id: string, body: string) {
    try {
      const result = await request(`/api/compositions/${compositionId}/blocks/${id}`, { body }, "PATCH");
      serverBodies.current.set(id, body);
      const localDraftId = blocks.find((block) => block.id === id)?.currentDraft?.id;
      if (result.block?.currentDraft?.id && result.block.currentDraft.id !== localDraftId) router.refresh();
      setMessage("Workspace saved.");
    } catch (error) {
      const previous = serverBodies.current.get(id);
      if (previous !== undefined) updateLocal(id, previous);
      setMessage(error instanceof Error ? error.message : "Auto-save failed");
    }
  }

  function onDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    const oldIndex = blocks.findIndex((block) => block.id === event.active.id);
    const newIndex = blocks.findIndex((block) => block.id === event.over?.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const previous = blocks;
    const reordered = arrayMove(blocks, oldIndex, newIndex);
    setBlocks(reordered);
    request(`/api/compositions/${compositionId}/transform`, {
      action: "reorder",
      blockIds: reordered.map((block) => block.id),
    }).catch((error) => {
      setBlocks(previous);
      setMessage(error instanceof Error ? error.message : "Reorder failed");
    });
  }

  function save(mode: "posts" | "thread", ids: string[]) {
    if (!ids.length) {
      setMessage("Select at least one card.");
      return;
    }
    mutate(async () => {
      const result = await request(`/api/compositions/${compositionId}/save`, { mode, blockIds: ids });
      if (mode === "posts" && result.drafts?.length) {
        router.push(`/drafts/review?ids=${encodeURIComponent(result.drafts.map((draft: { id: string }) => draft.id).join(","))}`);
      }
      if (mode === "thread" && result.draft?.id) router.push(`/drafts/${result.draft.id}`);
    }, mode === "posts" ? "Selected posts saved to Drafts." : undefined);
  }

  return (
    <DndContext id={`composition-${compositionId}`} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <div className="grid gap-5">
        <div className="ui-card motion-pop flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-zinc-950">Version {version}</span>
            <Select
              aria-label="Composition version"
              value={compositionId}
              onChange={(event) => router.push(`/compose/${event.target.value}`)}
              className="w-36"
            >
              {versions.map((item) => <option key={item.id} value={item.id}>Version {item.version}</option>)}
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Requested post count"
              type="number"
              min={1}
              max={10}
              value={requestedCount}
              onChange={(event) => setRequestedCount(Number(event.target.value))}
              className="w-24"
            />
            <Button
              size="sm"
              disabled={isPending}
              onClick={() => mutate(async () => {
                const result = await request("/api/ai/generate", {
                  contentInputId,
                  requestedPostCount: requestedCount,
                });
                router.push(`/compose/${result.composition.id}`);
              })}
            >
              <Sparkles className="h-3.5 w-3.5" />New version
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" disabled={isPending} onClick={() => save("posts", selected)}>
            <Save className="h-3.5 w-3.5" />Save selected as posts
          </Button>
          <Button size="sm" disabled={isPending || selected.length < 2} onClick={() => save("thread", selected)}>
            Save selected as thread
          </Button>
          <Button
            size="sm"
            disabled={isPending || selected.length < 2}
            onClick={() => mutate(
              () => request(`/api/compositions/${compositionId}/transform`, { action: "merge", blockIds: selected }),
              "Cards merged. Use Polish if the result needs smoothing.",
            )}
          >
            <Merge className="h-3.5 w-3.5" />Merge selected
          </Button>
          <Button
            size="sm"
            disabled={isPending}
            onClick={() => mutate(
              () => request(`/api/compositions/${compositionId}/blocks`, { body: "New post idea" }),
            )}
          >
            <Plus className="h-3.5 w-3.5" />Add post
          </Button>
        </div>

        {message ? (
          <p className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700" aria-live="polite">{message}</p>
        ) : null}

        <SortableContext items={blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
          <div className="grid gap-4">
            {blocks.map((block, index) => (
              <CompositionCard
                key={block.id}
                block={block}
                number={index + 1}
                selected={selected.includes(block.id)}
                disabled={isPending}
                onSelect={(checked) => setSelected((current) => checked ? [...current, block.id] : current.filter((id) => id !== block.id))}
                onChange={(body) => updateLocal(block.id, body)}
                onAutoSave={(body) => saveBody(block.id, body)}
                onSave={() => save("posts", [block.id])}
                onDelete={() => mutate(() => request(`/api/compositions/${compositionId}/blocks/${block.id}`, {}, "DELETE"))}
                onSplit={(mode, offset, count) => mutate(() => request(`/api/compositions/${compositionId}/transform`, {
                  action: "split",
                  blockId: block.id,
                  mode,
                  offset,
                  count,
                }))}
                onPolish={() => mutate(
                  () => request(`/api/compositions/${compositionId}/transform`, { action: "polish", blockId: block.id }),
                  "Post polished.",
                )}
              />
            ))}
          </div>
        </SortableContext>
        {isPending ? <p className="flex items-center gap-2 text-sm text-zinc-500" aria-live="polite"><Loader2 className="h-4 w-4 animate-spin" />Working...</p> : null}
      </div>
    </DndContext>
  );
}

function CompositionCard({
  block,
  number,
  selected,
  disabled,
  onSelect,
  onChange,
  onAutoSave,
  onSave,
  onDelete,
  onSplit,
  onPolish,
}: {
  block: Block;
  number: number;
  selected: boolean;
  disabled: boolean;
  onSelect: (checked: boolean) => void;
  onChange: (body: string) => void;
  onAutoSave: (body: string) => void;
  onSave: () => void;
  onDelete: () => void;
  onSplit: (mode: "cursor" | "ai", offset?: number, count?: number) => void;
  onPolish: () => void;
}) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [splitCount, setSplitCount] = useState(2);
  const [dirty, setDirty] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });

  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      onAutoSave(block.body);
      setDirty(false);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [block.body, dirty, onAutoSave]);

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "ui-card p-4 transition duration-200",
        selected ? "border-blue-400 ring-2 ring-blue-400/30" : "border-zinc-200",
        isDragging && "z-50 scale-[0.99] opacity-70 shadow-2xl",
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" aria-label={`Reorder post ${number}`} className="cursor-grab text-zinc-400" {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4" />
          </button>
          <label className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
            <input type="checkbox" checked={selected} onChange={(event) => onSelect(event.target.checked)} />
            Post {number}
          </label>
          {block.currentDraft ? <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">Saved · {block.currentDraft.status}</span> : null}
        </div>
        <span className={cn("text-xs font-medium", block.characterCount > 280 ? "text-rose-600" : "text-zinc-500")}>
          {block.characterCount}/280
        </span>
      </div>
      <Textarea
        ref={textarea}
        value={block.body}
        rows={7}
        onChange={(event) => {
          onChange(event.target.value);
          setDirty(true);
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="primary" disabled={disabled || block.characterCount > 280} onClick={onSave}>
          <Save className="h-3.5 w-3.5" />Save post
        </Button>
        <Button size="sm" disabled={disabled} onClick={() => onSplit("cursor", textarea.current?.selectionStart)}>
          <Scissors className="h-3.5 w-3.5" />Split at cursor
        </Button>
        <Input
          aria-label={`AI split count for post ${number}`}
          type="number"
          min={2}
          max={20}
          value={splitCount}
          onChange={(event) => setSplitCount(Number(event.target.value))}
          className="h-8 w-20"
        />
        <Button size="sm" disabled={disabled} onClick={() => onSplit("ai", undefined, splitCount)}>AI split</Button>
        <Button size="sm" disabled={disabled} onClick={onPolish}><Sparkles className="h-3.5 w-3.5" />Polish</Button>
        <Button size="sm" variant="danger" disabled={disabled} onClick={onDelete}><Trash2 className="h-3.5 w-3.5" />Remove</Button>
      </div>
    </article>
  );
}
