"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

const tones = [
  ["PROFESSIONAL", "Professional"],
  ["WARM", "Warm"],
  ["BOLD", "Bold"],
  ["FUNNY", "Funny"],
  ["EDUCATIONAL", "Educational"],
  ["INSPIRATIONAL", "Inspirational"],
  ["DIRECT", "Direct"],
  ["STORY_DRIVEN", "Story-driven"],
  ["THOUGHT_LEADER", "Thought-leader"],
  ["FAITH_BASED", "Faith-based"],
] as const;

type BrandProfile = {
  brandName: string;
  bio: string;
  targetAudience: string;
  mainNiche: string;
  secondaryNiches: string[];
  tone: string;
  contentPillars: string[];
  thingsToAvoid: string;
  preferredPostLength: string;
  emojiPreference: string;
  hashtagPreference: string;
  postingFrequency: string;
  autoPostingEnabled: boolean;
  approvalRequired: boolean;
};

export function BrandForm({ profile }: { profile: BrandProfile }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch("/api/brand-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: formData.get("brandName"),
          bio: formData.get("bio"),
          targetAudience: formData.get("targetAudience"),
          mainNiche: formData.get("mainNiche"),
          secondaryNiches: splitList(formData.get("secondaryNiches")),
          tone: formData.get("tone"),
          contentPillars: splitList(formData.get("contentPillars")),
          thingsToAvoid: formData.get("thingsToAvoid"),
          preferredPostLength: formData.get("preferredPostLength"),
          emojiPreference: formData.get("emojiPreference"),
          hashtagPreference: formData.get("hashtagPreference"),
          postingFrequency: formData.get("postingFrequency"),
          autoPostingEnabled: formData.get("autoPostingEnabled") === "on",
          approvalRequired: formData.get("approvalRequired") === "on",
        }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || "Could not save brand voice.");
        return;
      }
      router.refresh();
      setMessage("Brand voice saved.");
    });
  }

  return (
    <form action={onSubmit} className="ui-card motion-pop grid gap-5 p-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Brand name">
          <Input name="brandName" defaultValue={profile.brandName} required />
        </Field>
        <Field label="Main niche">
          <Input name="mainNiche" defaultValue={profile.mainNiche} placeholder="creator business, tech, relationships" />
        </Field>
      </div>
      <Field label="Bio / creator description">
        <Textarea name="bio" rows={4} defaultValue={profile.bio} />
      </Field>
      <Field label="Target audience">
        <Textarea name="targetAudience" rows={3} defaultValue={profile.targetAudience} />
      </Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Tone of voice">
          <Select name="tone" defaultValue={profile.tone}>
            {tones.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Posting frequency">
          <Input name="postingFrequency" defaultValue={profile.postingFrequency} />
        </Field>
        <Field label="Secondary niches" hint="Comma-separated.">
          <Input name="secondaryNiches" defaultValue={profile.secondaryNiches.join(", ")} />
        </Field>
        <Field label="Content pillars" hint="Comma-separated.">
          <Input name="contentPillars" defaultValue={profile.contentPillars.join(", ")} />
        </Field>
        <Field label="Preferred post length">
          <Select name="preferredPostLength" defaultValue={profile.preferredPostLength}>
            <option value="short">Short</option>
            <option value="medium">Medium</option>
            <option value="long">Long</option>
          </Select>
        </Field>
        <Field label="Emoji preference">
          <Select name="emojiPreference" defaultValue={profile.emojiPreference}>
            <option value="none">None</option>
            <option value="sparingly">Sparingly</option>
            <option value="often">Often</option>
          </Select>
        </Field>
        <Field label="Hashtag preference">
          <Select name="hashtagPreference" defaultValue={profile.hashtagPreference}>
            <option value="none">None</option>
            <option value="sparingly">Sparingly</option>
            <option value="when helpful">When helpful</option>
          </Select>
        </Field>
      </div>
      <Field label="Things to avoid">
        <Textarea name="thingsToAvoid" rows={4} defaultValue={profile.thingsToAvoid} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-11 items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50/80 px-3 py-3 text-sm font-medium text-zinc-800">
          <input name="approvalRequired" type="checkbox" defaultChecked={profile.approvalRequired} />
          Require my approval before posting
        </label>
        <label className="flex min-h-11 items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50/80 px-3 py-3 text-sm font-medium text-zinc-800">
          <input name="autoPostingEnabled" type="checkbox" defaultChecked={profile.autoPostingEnabled} />
          Allow auto-posting after AI generation
        </label>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save brand voice
        </Button>
        {message ? <span className="text-sm text-zinc-600" aria-live="polite">{message}</span> : null}
      </div>
    </form>
  );
}

function splitList(value: FormDataEntryValue | null) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
