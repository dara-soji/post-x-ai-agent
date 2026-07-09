"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";

export function AIProviderForm() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [providerMode, setProviderMode] = useState("MOCK");
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch("/api/ai-providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerMode: formData.get("providerMode"),
          apiKey: formData.get("apiKey"),
          model: formData.get("model"),
          isDefault: formData.get("isDefault") === "on",
          test: formData.get("test") === "on",
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(result?.error || "Could not save provider.");
        return;
      }
      router.refresh();
      setMessage("Provider saved.");
    });
  }

  return (
    <form action={onSubmit} className="ui-card motion-pop grid gap-4 p-5">
      <Field label="Provider mode">
        <Select name="providerMode" value={providerMode} onChange={(event) => setProviderMode(event.target.value)}>
          <option value="MOCK">Mock provider</option>
          <option value="OPENAI_API_KEY">OpenAI API Key</option>
          <option value="ANTHROPIC_API_KEY">Claude API Key</option>
          <option value="OPENAI_CODEX_OAUTH">Codex / ChatGPT OAuth, experimental</option>
        </Select>
      </Field>
      <Field label="API key" hint="Stored encrypted server-side and never returned to the browser after save. Leave blank to keep an existing key.">
        <Input name="apiKey" type="password" disabled={providerMode === "MOCK" || providerMode === "OPENAI_CODEX_OAUTH"} />
      </Field>
      <Field label="Model override">
        <Input
          name="model"
          placeholder={
            providerMode === "ANTHROPIC_API_KEY"
              ? "claude-opus-4-8"
              : providerMode === "OPENAI_API_KEY"
                ? "gpt-5.5"
                : "optional"
          }
        />
      </Field>
      {providerMode === "OPENAI_CODEX_OAUTH" ? (
        <div className="rounded-md border border-amber-500/25 bg-amber-500/10 p-3 text-sm leading-6 text-amber-900">
          Codex OAuth is present as an experimental adapter shell for personal/self-hosted use only.
          The app does not call private ChatGPT endpoints or scraped session tokens.
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-11 items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50/80 px-3 py-3 text-sm font-medium text-zinc-800">
          <input name="isDefault" type="checkbox" defaultChecked />
          Use as default provider
        </label>
        <label className="flex min-h-11 items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50/80 px-3 py-3 text-sm font-medium text-zinc-800">
          <input name="test" type="checkbox" />
          Test connection on save
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Save provider
        </Button>
        {providerMode === "OPENAI_CODEX_OAUTH" ? (
          <Button type="button" disabled>
            <PlugZap className="h-4 w-4" />
            Connect ChatGPT/Codex
          </Button>
        ) : null}
        {message ? <span className="text-sm text-zinc-600" aria-live="polite">{message}</span> : null}
      </div>
    </form>
  );
}
