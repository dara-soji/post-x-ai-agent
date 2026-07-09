"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, Loader2, Megaphone, Send } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";

export type PublishCampaignOption = {
  id: string;
  name: string;
  status: string;
  timezone: string;
  startsOn: string;
  endsOn: string;
  defaultPostTime: string;
  slots: Array<{
    id: string;
    plannedAt: string;
    label: string;
    draftPostId: string | null;
    locked: boolean;
  }>;
};

export type PublishOptionsDraft = {
  id: string;
  status: string;
  scheduledAt: string;
  scheduleTimezone: string;
  campaignManaged: boolean;
  campaignId?: string | null;
  campaignSlot?: {
    campaignId: string;
    campaignName: string;
    plannedAtLabel: string;
  } | null;
};

export function PublishOptionsPanel({
  draft,
  campaigns,
  disabled,
  disabledReason,
  nextHref,
}: {
  draft: PublishOptionsDraft;
  campaigns: PublishCampaignOption[];
  disabled?: boolean;
  disabledReason?: string;
  nextHref?: string | null;
}) {
  const router = useRouter();
  const preferredCampaignId = draft.campaignSlot?.campaignId || draft.campaignId || "";
  const defaultCampaignId = campaigns.some((campaign) => campaign.id === preferredCampaignId)
    ? preferredCampaignId
    : campaigns[0]?.id || "";
  const [scheduledAt, setScheduledAt] = useState(draft.scheduledAt);
  const [campaignId, setCampaignId] = useState(defaultCampaignId);
  const selectedCampaign = campaigns.find((campaign) => campaign.id === campaignId);
  const firstOpenSlot = selectedCampaign?.slots.find((slot) => !slot.draftPostId && !slot.locked)?.id || "";
  const [slotMode, setSlotMode] = useState<"existing" | "new">("existing");
  const [slotId, setSlotId] = useState(firstOpenSlot);
  const [slotDate, setSlotDate] = useState(selectedCampaign?.startsOn || "");
  const [slotTime, setSlotTime] = useState(selectedCampaign?.defaultPostTime || "09:00");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const approved = ["APPROVED", "SCHEDULED"].includes(draft.status);
  const actionPrefix = approved ? "" : "Approve and ";

  const openSlots = useMemo(
    () => selectedCampaign?.slots.filter((slot) => !slot.draftPostId && !slot.locked) || [],
    [selectedCampaign],
  );

  function submit(payload: Record<string, unknown>, success: string) {
    if (disabled) {
      setMessage(disabledReason || "Save your edits before choosing a publish option.");
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const response = await fetch(`/api/drafts/${draft.id}/publish-flow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "Action failed.");
        return;
      }
      setMessage(success);
      router.refresh();
    });
  }

  function scheduleOnce() {
    if (!scheduledAt) {
      setMessage("Choose a date and time first.");
      return;
    }
    submit({
      action: "schedule_once",
      scheduledAt: new Date(scheduledAt).toISOString(),
      timezone: draft.scheduleTimezone,
    }, "Scheduled for X.");
  }

  function addToCampaign() {
    if (!selectedCampaign) {
      setMessage("Create a campaign before adding this draft to one.");
      return;
    }
    if (slotMode === "existing" && !slotId) {
      setMessage("Choose an empty campaign slot or create a new slot.");
      return;
    }
    submit({
      action: "campaign_slot",
      campaignId: selectedCampaign.id,
      ...(slotMode === "existing" ? { slotId } : { date: slotDate, time: slotTime }),
    }, "Added to campaign.");
  }

  return (
    <div className="grid gap-4 rounded-md border border-zinc-200 bg-zinc-50/80 p-4">
      <div>
        <p className="text-sm font-semibold text-zinc-950">Publish options</p>
        <p className="mt-1 text-xs text-zinc-500">
          Idea → Draft → {approved ? "Approved" : "Needs approval"} → Destination → Scheduled/Posted
        </p>
      </div>

      {draft.campaignManaged && draft.campaignSlot ? (
        <div className="rounded-md border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-900">
          This draft is controlled by{" "}
          <Link className="font-semibold underline" href={`/campaigns/${draft.campaignSlot.campaignId}`}>
            {draft.campaignSlot.campaignName}
          </Link>{" "}
          at {draft.campaignSlot.plannedAtLabel}.
        </div>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="grid gap-3 rounded-md border border-zinc-200 bg-white/70 p-3 transition hover:-translate-y-0.5 hover:border-zinc-300">
          <div>
            <p className="text-sm font-semibold text-zinc-950">Post now</p>
            <p className="mt-1 text-xs text-zinc-500">Approve and publish immediately.</p>
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={isPending || draft.campaignManaged}
            onClick={() => submit({ action: "post_now" }, "Posting started.")}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {actionPrefix}post now
          </Button>
        </div>

        <div className="grid gap-3 rounded-md border border-zinc-200 bg-white/70 p-3 transition hover:-translate-y-0.5 hover:border-zinc-300">
          <div>
            <p className="text-sm font-semibold text-zinc-950">Schedule once</p>
            <p className="mt-1 text-xs text-zinc-500">Pick one standalone date and time.</p>
          </div>
          <Input
            type="datetime-local"
            value={scheduledAt}
            readOnly={draft.campaignManaged}
            onChange={(event) => setScheduledAt(event.target.value)}
          />
          <Button type="button" disabled={isPending || draft.campaignManaged || !scheduledAt} onClick={scheduleOnce}>
            <CalendarClock className="h-4 w-4" />
            {actionPrefix}schedule
          </Button>
        </div>

        <div className="grid gap-3 rounded-md border border-zinc-200 bg-white/70 p-3 transition hover:-translate-y-0.5 hover:border-zinc-300">
          <div>
            <p className="text-sm font-semibold text-zinc-950">Add to campaign</p>
            <p className="mt-1 text-xs text-zinc-500">Use an empty slot or create a manual slot.</p>
          </div>
          <Select
            aria-label="Campaign"
            value={campaignId}
            disabled={!campaigns.length || draft.campaignManaged}
            onChange={(event) => {
              const next = event.target.value;
              const campaign = campaigns.find((item) => item.id === next);
              setCampaignId(next);
              setSlotId(campaign?.slots.find((slot) => !slot.draftPostId && !slot.locked)?.id || "");
              setSlotDate(campaign?.startsOn || "");
              setSlotTime(campaign?.defaultPostTime || "09:00");
            }}
          >
            {!campaigns.length ? <option value="">No campaigns yet</option> : null}
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>{campaign.name} ({campaign.status.toLowerCase()})</option>
            ))}
          </Select>
          <Select
            aria-label="Campaign slot mode"
            value={slotMode}
            disabled={!selectedCampaign || draft.campaignManaged}
            onChange={(event) => setSlotMode(event.target.value as "existing" | "new")}
          >
            <option value="existing">Use empty slot</option>
            <option value="new">Create new slot</option>
          </Select>
          {slotMode === "existing" ? (
            <Select
              aria-label="Campaign slot"
              value={slotId}
              disabled={!openSlots.length || draft.campaignManaged}
              onChange={(event) => setSlotId(event.target.value)}
            >
              {!openSlots.length ? <option value="">No empty slots</option> : null}
              {openSlots.map((slot) => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
            </Select>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Date">
                <Input
                  type="date"
                  min={selectedCampaign?.startsOn}
                  max={selectedCampaign?.endsOn}
                  value={slotDate}
                  disabled={draft.campaignManaged}
                  onChange={(event) => setSlotDate(event.target.value)}
                />
              </Field>
              <Field label="Time">
                <Input
                  type="time"
                  value={slotTime}
                  disabled={draft.campaignManaged}
                  onChange={(event) => setSlotTime(event.target.value)}
                />
              </Field>
            </div>
          )}
          <Button type="button" disabled={isPending || draft.campaignManaged || !selectedCampaign} onClick={addToCampaign}>
            <Megaphone className="h-4 w-4" />
            {actionPrefix}add
          </Button>
        </div>
      </div>

      {disabled ? <p className="text-xs text-amber-700" role="alert">{disabledReason || "Save edits before publishing."}</p> : null}
      {message ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700" aria-live="polite">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {message}
          </span>
          {nextHref ? <ButtonLink size="sm" href={nextHref}>Next draft</ButtonLink> : null}
        </div>
      ) : null}
    </div>
  );
}
