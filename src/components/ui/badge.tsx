import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "zinc" | "emerald" | "amber" | "rose" | "sky" | "violet";

const tones: Record<BadgeTone, string> = {
  zinc: "border-zinc-300/40 bg-zinc-100/70 text-zinc-700",
  emerald: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700",
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-800",
  rose: "border-rose-500/25 bg-rose-500/10 text-rose-700",
  sky: "border-sky-500/25 bg-sky-500/10 text-sky-700",
  violet: "border-violet-500/25 bg-violet-500/10 text-violet-700",
};

export function Badge({
  tone = "zinc",
  className,
  ...props
}: ComponentPropsWithoutRef<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "ui-badge",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
