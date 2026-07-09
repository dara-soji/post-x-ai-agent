"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function AuthPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "register">("sign-in");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setMessage(null);
    startTransition(async () => {
      const email = String(formData.get("email") || "");
      const password = String(formData.get("password") || "");
      const name = String(formData.get("name") || "");

      if (mode === "register") {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, name }),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          setMessage(result?.error || "Registration failed");
          return;
        }
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setMessage("Could not sign in with those credentials.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="auth-panel motion-pop rounded-lg border border-white/10 bg-[#0b0d14]/95 p-6 text-white shadow-[0_34px_100px_rgba(2,6,23,0.34)] backdrop-blur-xl">
      <div className="mb-6">
        <p className="text-sm font-semibold text-white">
          {mode === "sign-in" ? "Sign in" : "Create your workspace"}
        </p>
        <p className="mt-1 text-sm leading-6 text-zinc-400">
          Use the demo account after seeding, or create a local user for this MVP.
        </p>
      </div>
      <form action={onSubmit} className="grid gap-4">
        {mode === "register" ? (
          <Field label="Name">
            <Input name="name" autoComplete="name" placeholder="Dara Creator" />
          </Field>
        ) : null}
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        </Field>
        <Field label="Password" hint="Minimum 8 characters. The seed password is postpilot.">
          <Input name="password" type="password" autoComplete="current-password" required minLength={8} />
        </Field>

        {message ? (
          <p className="rounded-md border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {message}
          </p>
        ) : null}

        <Button type="submit" variant="primary" disabled={isPending} className="w-full">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <button
        type="button"
        className="mt-4 text-sm font-medium text-zinc-300 underline-offset-4 transition hover:text-white hover:underline"
        onClick={() => {
          setMessage(null);
          setMode((current) => (current === "sign-in" ? "register" : "sign-in"));
        }}
      >
        {mode === "sign-in" ? "Need an account? Register locally" : "Already have an account? Sign in"}
      </button>
    </div>
  );
}
