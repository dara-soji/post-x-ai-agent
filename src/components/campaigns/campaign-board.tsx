"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { addDays, addWeeks, format, startOfWeek } from "date-fns";
import { CalendarDays, GripVertical, Pencil, Plus, Rows3, Trash2 } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/status-badge";
import { cn } from "@/lib/utils";

type Draft = { id: string; body: string; status: string; updatedAt: string | Date };
type Slot = {
  id: string;
  plannedAt: string | Date;
  draftPostId: string | null;
  draftPost: Draft | null;
  scheduledPost: { id: string; status: string } | null;
  ideaTitle: string | null;
  ideaDescription: string;
  isManual: boolean;
  needsReschedule: boolean;
  rescheduleReason: string | null;
};

function columnDay(value: Date) {
  return format(value, "yyyy-MM-dd");
}

function localDay(value: string | Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function localTime(value: string | Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value || "";
  return `${part("hour")}:${part("minute")}`;
}

export function CampaignBoard({
  campaignId,
  timezone,
  initialDay,
  startsOn,
  endsOn,
  defaultPostTime,
  slots: initialSlots,
  backlog: initialBacklog,
}: {
  campaignId: string;
  timezone: string;
  initialDay: string;
  startsOn: string;
  endsOn: string;
  defaultPostTime: string;
  slots: Slot[];
  backlog: Draft[];
}) {
  const router = useRouter();
  const [slots, setSlots] = useState(initialSlots);
  const [backlog, setBacklog] = useState(initialBacklog);
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [dayRangeStart, setDayRangeStart] = useState(() => new Date(`${initialDay}T12:00:00Z`));
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const dailyColumns = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(dayRangeStart, index)),
    [dayRangeStart],
  );
  const weeklyColumns = useMemo(() => {
    const starts = slots.map((slot) =>
      startOfWeek(new Date(`${localDay(slot.plannedAt, timezone)}T12:00:00Z`), { weekStartsOn: 1 }),
    );
    const unique = new Map(starts.map((date) => [columnDay(date), date]));
    return [...unique.values()].sort((a, b) => a.getTime() - b.getTime());
  }, [slots, timezone]);

  function onDragEnd(event: DragEndEvent) {
    const data = event.active.data.current as { draftPostId?: string; sourceSlotId?: string | null } | undefined;
    if (!data?.draftPostId || !event.over) return;
    const targetSlotId = String(event.over.id).startsWith("slot:") ? String(event.over.id).slice(5) : null;
    if (targetSlotId === data.sourceSlotId) return;
    if (!targetSlotId && event.over.id !== "backlog") return;

    const previousSlots = slots;
    const previousBacklog = backlog;
    const dragged = slots.find((slot) => slot.id === data.sourceSlotId)?.draftPost
      || backlog.find((draft) => draft.id === data.draftPostId);
    if (!dragged) return;
    const target = targetSlotId ? slots.find((slot) => slot.id === targetSlotId) : null;
    const displaced = target?.draftPost && target.draftPost.id !== dragged.id ? target.draftPost : null;

    setSlots((current) => current.map((slot) => {
      if (slot.id === data.sourceSlotId) {
        return { ...slot, draftPostId: displaced?.id || null, draftPost: displaced || null };
      }
      if (slot.id === targetSlotId) {
        return { ...slot, draftPostId: dragged.id, draftPost: dragged, needsReschedule: false, rescheduleReason: null };
      }
      return slot;
    }));
    setBacklog((current) => {
      const withoutMoved = current.filter((draft) => draft.id !== dragged.id && draft.id !== displaced?.id);
      if (!targetSlotId) return [...withoutMoved, dragged];
      if (displaced && !data.sourceSlotId) return [...withoutMoved, displaced];
      return withoutMoved;
    });

    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/board`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftPostId: data.draftPostId,
          sourceSlotId: data.sourceSlotId || null,
          targetSlotId,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setSlots(previousSlots);
        setBacklog(previousBacklog);
        setMessage(result?.error || "The card could not be moved.");
        return;
      }
      router.refresh();
    });
  }

  function createSlot(date: string) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/slots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, time: defaultPostTime }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "The slot could not be added.");
        return;
      }
      setSlots((current) => [...current, result.slot].sort(
        (a, b) => new Date(a.plannedAt).getTime() - new Date(b.plannedAt).getTime(),
      ));
      router.refresh();
    });
  }

  function updateSlot(slotId: string, input: { date?: string; time?: string }) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/slots/${slotId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "The slot time could not be changed.");
        return;
      }
      setSlots((current) => current.map((slot) =>
        slot.id === slotId
          ? { ...slot, plannedAt: result.slot.plannedAt, isManual: true, needsReschedule: false, rescheduleReason: null }
          : slot,
      ).sort((a, b) => new Date(a.plannedAt).getTime() - new Date(b.plannedAt).getTime()));
      router.refresh();
    });
  }

  function deleteSlot(slot: Slot) {
    if (slot.draftPost && !window.confirm("Delete this slot and return its draft to Available drafts?")) return;
    const previousSlots = slots;
    const previousBacklog = backlog;
    setSlots((current) => current.filter((item) => item.id !== slot.id));
    if (slot.draftPost) {
      setBacklog((current) => [slot.draftPost!, ...current.filter((draft) => draft.id !== slot.draftPost!.id)]);
    }
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/campaigns/${campaignId}/slots/${slot.id}`, { method: "DELETE" });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setSlots(previousSlots);
        setBacklog(previousBacklog);
        setMessage(result?.error || "The slot could not be deleted.");
        return;
      }
      router.refresh();
    });
  }

  const columns = mode === "daily" ? dailyColumns : weeklyColumns;
  return (
    <DndContext id={`campaign-${campaignId}`} sensors={sensors} onDragEnd={onDragEnd}>
      <div className="ui-card motion-pop">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 p-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">Campaign schedule</h2>
            <p className="mt-1 text-xs text-zinc-500">Drag any available draft onto a slot. Occupied slots swap.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={mode === "daily" ? "primary" : "secondary"} onClick={() => setMode("daily")}>
              <CalendarDays className="h-3.5 w-3.5" />Days
            </Button>
            <Button size="sm" variant={mode === "weekly" ? "primary" : "secondary"} onClick={() => setMode("weekly")}>
              <Rows3 className="h-3.5 w-3.5" />Weeks
            </Button>
            {mode === "daily" ? (
              <>
                <Button size="sm" onClick={() => setDayRangeStart((value) => addWeeks(value, -1))}>Previous</Button>
                <Button size="sm" onClick={() => setDayRangeStart((value) => addWeeks(value, 1))}>Next</Button>
              </>
            ) : null}
          </div>
        </div>
        {message ? <p className="border-b border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-700" role="alert">{message}</p> : null}
        <div className="flex gap-3 overflow-x-auto p-4" aria-busy={isPending}>
          <Backlog drafts={backlog} />
          {columns.map((column) => {
            const key = columnDay(column);
            const columnSlots = slots.filter((slot) => {
              const day = localDay(slot.plannedAt, timezone);
              if (mode === "daily") return day === key;
              return columnDay(startOfWeek(new Date(`${day}T12:00:00Z`), { weekStartsOn: 1 })) === key;
            });
            return (
              <div key={key} className="w-72 shrink-0 rounded-md border border-zinc-200 bg-zinc-50/80 p-3">
                <p className="text-sm font-semibold text-zinc-900">
                  {mode === "daily" ? format(column, "EEE d MMM") : `Week of ${format(column, "d MMM")}`}
                </p>
                <div className="mt-3 space-y-3">
                  {columnSlots.map((slot) => (
                    <SlotDrop
                      key={slot.id}
                      slot={slot}
                      timezone={timezone}
                      startsOn={startsOn}
                      endsOn={endsOn}
                      disabled={isPending}
                      onChange={updateSlot}
                      onDelete={deleteSlot}
                    />
                  ))}
                  {!columnSlots.length ? <p className="rounded-md border border-dashed border-zinc-300 p-3 text-xs text-zinc-500">No campaign slots.</p> : null}
                  {mode === "daily" && key >= startsOn && key <= endsOn ? (
                    <Button
                      type="button"
                      size="sm"
                      className="w-full"
                      disabled={isPending}
                      onClick={() => createSlot(key)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add slot
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DndContext>
  );
}

function Backlog({ drafts }: { drafts: Draft[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: "backlog" });
  return (
    <div ref={setNodeRef} className={cn("w-72 shrink-0 rounded-md border border-zinc-200 bg-zinc-100/80 p-3 transition", isOver && "ring-2 ring-blue-400/70")}>
      <p className="text-sm font-semibold text-zinc-900">Available drafts</p>
      <div className="mt-3 space-y-3">
        {drafts.map((draft) => <DraftCard key={draft.id} draft={draft} sourceSlotId={null} />)}
        {!drafts.length ? <p className="rounded-md border border-dashed border-zinc-300 bg-white/70 p-3 text-xs text-zinc-500">No drafts are available to allocate.</p> : null}
      </div>
    </div>
  );
}

function SlotDrop({
  slot,
  timezone,
  startsOn,
  endsOn,
  disabled,
  onChange,
  onDelete,
}: {
  slot: Slot;
  timezone: string;
  startsOn: string;
  endsOn: string;
  disabled: boolean;
  onChange: (slotId: string, input: { date?: string; time?: string }) => void;
  onDelete: (slot: Slot) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${slot.id}` });
  const locked = slot.scheduledPost?.status === "POSTING" || slot.scheduledPost?.status === "POSTED";
  return (
    <div ref={setNodeRef} className={cn("min-h-24 rounded-md border border-dashed border-zinc-300 p-2 transition duration-200", isOver && "border-blue-400 bg-blue-500/10 ring-2 ring-blue-400/30")}>
      <div className="mb-2 grid grid-cols-[1fr_88px_auto] gap-1">
        <input
          aria-label="Slot date"
          type="date"
          min={startsOn}
          max={endsOn}
          value={localDay(slot.plannedAt, timezone)}
          disabled={disabled || locked}
          onChange={(event) => onChange(slot.id, { date: event.target.value })}
          className="ui-field-control ui-field-control--compact h-7 min-w-0 px-1 text-[11px] disabled:cursor-not-allowed disabled:opacity-60"
        />
        <input
          aria-label="Slot time"
          type="time"
          value={localTime(slot.plannedAt, timezone)}
          disabled={disabled || locked}
          onChange={(event) => onChange(slot.id, { time: event.target.value })}
          className="ui-field-control ui-field-control--compact h-7 min-w-0 px-1 text-[11px] disabled:cursor-not-allowed disabled:opacity-60"
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-zinc-500 hover:text-rose-600"
          aria-label="Delete slot"
          disabled={disabled || locked}
          onClick={() => onDelete(slot)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      {slot.rescheduleReason && !["POSTING", "POSTED"].includes(slot.scheduledPost?.status || "") ? (
        <p className="mb-2 text-xs text-amber-700">{slot.rescheduleReason}</p>
      ) : null}
      {slot.draftPost ? (
        <DraftCard draft={slot.draftPost} sourceSlotId={slot.id} scheduleStatus={slot.scheduledPost?.status} />
      ) : (
        <div className="flex min-h-14 items-center justify-center text-xs text-zinc-400">
          {slot.ideaTitle || "Drop draft here"}
        </div>
      )}
    </div>
  );
}

function DraftCard({
  draft,
  sourceSlotId,
  warning,
  scheduleStatus,
}: {
  draft: Draft;
  sourceSlotId: string | null;
  warning?: string | null;
  scheduleStatus?: string;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `draft:${draft.id}`,
    data: { draftPostId: draft.id, sourceSlotId },
    disabled: scheduleStatus === "POSTING" || scheduleStatus === "POSTED",
  });
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "touch-none select-none rounded-md border border-zinc-200 bg-white/80 p-3 shadow-sm transition duration-200",
        scheduleStatus === "POSTING" || scheduleStatus === "POSTED"
          ? "cursor-not-allowed"
          : "cursor-grab hover:-translate-y-0.5 hover:border-blue-400/60 active:cursor-grabbing",
        isDragging && "z-50 scale-[0.98] opacity-75 shadow-2xl ring-2 ring-blue-400/40",
      )}
    >
      <div className="flex items-start gap-2" {...listeners} {...attributes}>
        <span className="mt-0.5 text-zinc-400" aria-hidden="true">
          <GripVertical className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <StatusBadge status={scheduleStatus || draft.status} />
          <p className="mt-2 line-clamp-4 text-xs leading-5 text-zinc-700">{draft.body}</p>
          {warning ? <p className="mt-2 text-xs text-amber-700">{warning}</p> : null}
        </div>
      </div>
      <div className="mt-3 flex justify-end border-t border-zinc-100 pt-2">
        <ButtonLink href={`/drafts/${draft.id}`} size="sm" variant="ghost">
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </ButtonLink>
      </div>
    </article>
  );
}
