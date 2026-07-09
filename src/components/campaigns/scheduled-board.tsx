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
import { GripVertical } from "lucide-react";
import { zonedCampaignDate } from "@/lib/campaigns/slots";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/status-badge";
import { cn } from "@/lib/utils";

type BoardPost = {
  id: string;
  scheduledAt: string | Date;
  timezone: string;
  status: string;
  draftPost: { body: string };
  campaignSlot: { campaign: { id: string; name: string } } | null;
};

function columnDay(value: Date) {
  return format(value, "yyyy-MM-dd");
}

function dateAndTime(value: string | Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value || "";
  return { date: `${part("year")}-${part("month")}-${part("day")}`, time: `${part("hour")}:${part("minute")}` };
}

export function ScheduledBoard({ initialPosts }: { initialPosts: BoardPost[] }) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [week, setWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const dailyColumns = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(week, index)), [week]);
  const weeklyColumns = useMemo(() => {
    const values = posts.map((post) => {
      const { date } = dateAndTime(post.scheduledAt, post.timezone);
      return startOfWeek(new Date(`${date}T12:00:00Z`), { weekStartsOn: 1 });
    });
    return [...new Map(values.map((date) => [columnDay(date), date])).values()].sort((a, b) => a.getTime() - b.getTime());
  }, [posts]);

  function onDragEnd(event: DragEndEvent) {
    const data = event.active.data.current as { postId?: string } | undefined;
    if (!data?.postId || !event.over) return;
    const post = posts.find((item) => item.id === data.postId);
    if (!post) return;
    const target = String(event.over.id);
    const current = dateAndTime(post.scheduledAt, post.timezone);
    let targetDate: string;
    if (target.startsWith("day:")) {
      targetDate = target.slice(4);
    } else if (target.startsWith("week:")) {
      const targetWeek = new Date(`${target.slice(5)}T12:00:00Z`);
      const currentDate = new Date(`${current.date}T12:00:00Z`);
      const weekday = currentDate.getUTCDay() === 0 ? 7 : currentDate.getUTCDay();
      targetDate = columnDay(addDays(targetWeek, weekday - 1));
    } else {
      return;
    }
    const next = zonedCampaignDate(targetDate, current.time, post.timezone);
    if (next.getTime() === new Date(post.scheduledAt).getTime()) return;
    const previous = posts;
    setPosts((items) => items.map((item) => item.id === post.id ? { ...item, scheduledAt: next } : item));
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/scheduled-posts/${post.id}/move`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: next.toISOString() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setPosts(previous);
        setMessage(result?.error || "The scheduled post could not be moved.");
        return;
      }
      router.refresh();
    });
  }

  const columns = mode === "daily" ? dailyColumns : weeklyColumns;
  return (
    <DndContext id="scheduled-posts-board" sensors={sensors} onDragEnd={onDragEnd}>
      <div className="ui-card motion-pop">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 p-4">
          <p className="text-sm text-zinc-600">Drag future queued or paused posts to reschedule them.</p>
          <div className="flex gap-2">
            <Button size="sm" variant={mode === "daily" ? "primary" : "secondary"} onClick={() => setMode("daily")}>Days</Button>
            <Button size="sm" variant={mode === "weekly" ? "primary" : "secondary"} onClick={() => setMode("weekly")}>Weeks</Button>
            {mode === "daily" ? (
              <>
                <Button size="sm" onClick={() => setWeek((value) => addWeeks(value, -1))}>Previous</Button>
                <Button size="sm" onClick={() => setWeek((value) => addWeeks(value, 1))}>Next</Button>
              </>
            ) : null}
          </div>
        </div>
        {message ? <p className="border-b border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-700" role="alert">{message}</p> : null}
        <div className="flex gap-3 overflow-x-auto p-4" aria-busy={isPending}>
          {columns.map((column) => {
            const key = columnDay(column);
            const items = posts.filter((post) => {
              const { date } = dateAndTime(post.scheduledAt, post.timezone);
              if (mode === "daily") return date === key;
              return columnDay(startOfWeek(new Date(`${date}T12:00:00Z`), { weekStartsOn: 1 })) === key;
            });
            return (
              <ScheduleColumn
                key={key}
                id={`${mode === "daily" ? "day" : "week"}:${key}`}
                title={mode === "daily" ? format(column, "EEE d MMM") : `Week of ${format(column, "d MMM")}`}
                posts={items}
              />
            );
          })}
        </div>
      </div>
    </DndContext>
  );
}

function ScheduleColumn({ id, title, posts }: { id: string; title: string; posts: BoardPost[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const groups = posts.reduce((result, post) => {
    const label = post.campaignSlot?.campaign.name || "No campaign";
    const current = result.get(label) || [];
    current.push(post);
    result.set(label, current);
    return result;
  }, new Map<string, BoardPost[]>());
  return (
    <div ref={setNodeRef} className={cn("min-h-52 w-72 shrink-0 rounded-md border border-zinc-200 bg-zinc-50/80 p-3 transition", isOver && "ring-2 ring-blue-400/70")}>
      <p className="text-sm font-semibold text-zinc-900">{title}</p>
      <div className="mt-3 space-y-4">
        {[...groups.entries()].map(([label, items]) => (
          <div key={label}>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</p>
            <div className="space-y-2">{items.map((post) => <ScheduledCard key={post.id} post={post} />)}</div>
          </div>
        ))}
        {!posts.length ? <p className="rounded-md border border-dashed border-zinc-300 p-3 text-xs text-zinc-500">No posts.</p> : null}
      </div>
    </div>
  );
}

function ScheduledCard({ post }: { post: BoardPost }) {
  const disabled = ["POSTING", "POSTED", "CANCELLED"].includes(post.status);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `scheduled:${post.id}`,
    data: { postId: post.id },
    disabled,
  });
  const time = new Intl.DateTimeFormat("en", { timeZone: post.timezone, timeStyle: "short" }).format(new Date(post.scheduledAt));
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "rounded-md border border-zinc-200 bg-white/80 p-3 shadow-sm transition duration-200",
        !disabled && "hover:-translate-y-0.5 hover:border-blue-400/60",
        isDragging && "z-50 scale-[0.98] opacity-75 shadow-2xl ring-2 ring-blue-400/40",
      )}
    >
      <div className="flex gap-2">
        <button type="button" disabled={disabled} aria-label="Drag scheduled post" className="cursor-grab text-zinc-400 disabled:cursor-not-allowed" {...listeners} {...attributes}>
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={post.status} /><span className="text-xs text-zinc-500">{time}</span></div>
          <p className="mt-2 line-clamp-4 text-xs leading-5 text-zinc-700">{post.draftPost.body}</p>
        </div>
      </div>
    </article>
  );
}
