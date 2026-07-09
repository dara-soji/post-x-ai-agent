"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

const weekdays = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
  [6, "Sat"],
  [7, "Sun"],
] as const;

type CampaignFormValue = {
  id?: string;
  name: string;
  purpose: string;
  startsOn: string;
  endsOn: string;
  postsPerWeek: number;
  postingDays: number[];
  defaultPostTime: string;
  timezone: string;
};

export function CampaignForm({ initial }: { initial?: CampaignFormValue }) {
  const router = useRouter();
  const [postsPerWeek, setPostsPerWeek] = useState(initial?.postsPerWeek || 3);
  const [postingDays, setPostingDays] = useState<number[]>(initial?.postingDays || [1, 3, 5]);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggleDay(day: number) {
    setPostingDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort(),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (!postingDays.length) {
      setMessage("Select at least one posting day.");
      return;
    }
    if (postingDays.length > postsPerWeek) {
      setMessage("The number of posting days cannot exceed the posts per week.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const payload = {
        name: formData.get("name"),
        purpose: formData.get("purpose"),
        startsOn: formData.get("startsOn"),
        endsOn: formData.get("endsOn"),
        postsPerWeek,
        postingDays,
        defaultPostTime: formData.get("defaultPostTime"),
        timezone: formData.get("timezone"),
      };
      const endpoint = initial?.id ? `/api/campaigns/${initial.id}` : "/api/campaigns";
      const response = await fetch(endpoint, {
        method: initial?.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "Could not save campaign.");
        return;
      }
      const id = initial?.id || result.campaign.id;
      if (!initial?.id) router.push(`/campaigns/${id}`);
      router.refresh();
      if (initial?.id) setMessage("Campaign settings saved.");
    });
  }

  const timezone = initial?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return (
    <form onSubmit={submit} className="ui-card motion-pop grid gap-5 p-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Campaign name">
          <Input name="name" required maxLength={120} defaultValue={initial?.name} placeholder="Autumn product launch" />
        </Field>
        <Field label="Timezone">
          <Input name="timezone" required defaultValue={timezone} />
        </Field>
      </div>
      <Field label="Purpose">
        <Textarea
          name="purpose"
          required
          maxLength={2000}
          rows={3}
          defaultValue={initial?.purpose}
          placeholder="What this campaign should achieve and who it is for."
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Start date">
          <Input name="startsOn" type="date" required defaultValue={initial?.startsOn} />
        </Field>
        <Field label="End date">
          <Input name="endsOn" type="date" required defaultValue={initial?.endsOn} />
        </Field>
        <Field label="Posts per week">
          <Select
            name="postsPerWeek"
            value={postsPerWeek}
            onChange={(event) => setPostsPerWeek(Number(event.target.value))}
          >
            {Array.from({ length: 21 }, (_, index) => index + 1).map((count) => <option key={count}>{count}</option>)}
          </Select>
        </Field>
        <Field label="Default posting time">
          <Input name="defaultPostTime" type="time" required defaultValue={initial?.defaultPostTime || "09:00"} />
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-zinc-800">Posting days</legend>
        <p className="mt-1 text-xs text-zinc-500">
          Select up to {postsPerWeek} days. Posts are distributed across the selected days.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {weekdays.map(([day, label]) => (
            <Button
              key={day}
              type="button"
              size="sm"
              variant={postingDays.includes(day) ? "primary" : "secondary"}
              aria-pressed={postingDays.includes(day)}
              onClick={() => toggleDay(day)}
            >
              {label}
            </Button>
          ))}
        </div>
      </fieldset>
      {message ? <p className="text-sm text-rose-600" role="alert">{message}</p> : null}
      <div>
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {initial?.id ? "Save campaign" : "Create campaign"}
        </Button>
      </div>
    </form>
  );
}
