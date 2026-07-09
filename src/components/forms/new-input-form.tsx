"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

const sourceTypes = [
  ["TEXT", "Text idea"],
  ["LONG_NOTE", "Long-form note"],
  ["IMAGE", "Image"],
  ["VIDEO", "Video"],
  ["LINK", "Link"],
  ["AUDIO", "Voice/audio note"],
  ["SCREENSHOT", "Screenshot"],
  ["RAW_CAPTION", "Raw caption"],
  ["TOPIC", "Topic idea"],
] as const;

export function NewInputForm({
  campaigns,
}: {
  campaigns: Array<{ id: string; name: string; status: string }>;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setMessage(null);
    startTransition(async () => {
      const tags = String(formData.get("tags") || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
      const generateNow = formData.get("generateNow") === "on";

      const response = await fetch("/api/content-inputs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          description: formData.get("description"),
          rawText: formData.get("rawText"),
          sourceType: formData.get("sourceType"),
          linkUrl: formData.get("linkUrl"),
          tags,
          campaignId: formData.get("campaignId") || null,
          contentPillar: formData.get("contentPillar"),
        }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || "Could not create input");
        return;
      }

      const { input } = await response.json();
      const files = formData.getAll("files").filter((file): file is File => file instanceof File && file.size > 0);

      for (const file of files) {
        const uploadForm = new FormData();
        uploadForm.set("file", file);
        uploadForm.set("contentInputId", input.id);
        const uploadResponse = await fetch("/api/media", { method: "POST", body: uploadForm });
        if (!uploadResponse.ok) {
          setMessage("Input was saved, but one media upload failed.");
        }
      }

      if (generateNow) {
        const generation = await fetch("/api/ai/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentInputId: input.id }),
        });
        if (generation.ok) {
          const result = await generation.json();
          const composition = result.composition;
          router.push(composition ? `/compose/${composition.id}` : "/inbox");
          router.refresh();
          return;
        }
        setMessage("Input saved, but generation failed. You can generate from the inbox.");
      }

      router.push("/inbox");
      router.refresh();
    });
  }

  return (
    <form action={onSubmit} className="ui-card motion-pop grid gap-5 p-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Title">
          <Input name="title" required maxLength={140} placeholder="What are you working on?" />
        </Field>
        <Field label="Source type">
          <Select name="sourceType" defaultValue="TEXT">
            {sourceTypes.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Description">
        <Textarea name="description" rows={3} placeholder="Useful context, audience, desired angle, or why this matters." />
      </Field>

      <Field label="Raw notes / draft">
        <Textarea name="rawText" rows={8} placeholder="Paste rough notes, a messy caption, transcript, idea fragments, or a draft post." />
      </Field>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Link">
          <Input name="linkUrl" type="url" placeholder="https://example.com" />
        </Field>
        <Field label="Tags" hint="Comma-separated tags.">
          <Input name="tags" placeholder="launch, founder notes, product" />
        </Field>
        <Field label="Campaign">
          <Select name="campaignId" defaultValue="">
            <option value="">No campaign</option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name} ({campaign.status.toLowerCase()})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Content pillar">
          <Input name="contentPillar" placeholder="Education, story, trend commentary" />
        </Field>
      </div>

      <Field label="Media uploads" hint="Images and videos are stored locally for V1. AI media analysis is scaffolded for later.">
        <Input name="files" type="file" multiple accept="image/*,video/*" />
      </Field>

      <label className="flex min-h-11 items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50/80 px-3 py-3 text-sm font-medium text-zinc-800">
        <input name="generateNow" type="checkbox" className="h-4 w-4 rounded border-zinc-300" defaultChecked />
        Generate draft options after saving
      </label>

      {message ? <p className="rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-sm text-amber-800" role="alert">{message}</p> : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Save input
        </Button>
        <Button type="button" onClick={() => router.push("/inbox")}>
          <UploadCloud className="h-4 w-4" />
          Back to inbox
        </Button>
      </div>
    </form>
  );
}
