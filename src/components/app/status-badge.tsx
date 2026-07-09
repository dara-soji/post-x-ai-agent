import { Badge } from "@/components/ui/badge";

const toneByStatus: Record<string, "zinc" | "emerald" | "amber" | "rose" | "sky" | "violet"> = {
  RAW_INPUT: "zinc",
  AI_GENERATED: "sky",
  NEEDS_REVIEW: "amber",
  EDITED: "violet",
  APPROVED: "emerald",
  SCHEDULED: "sky",
  PAUSED: "amber",
  POSTING: "violet",
  POSTED: "emerald",
  FAILED: "rose",
  CANCELLED: "zinc",
  RAW: "zinc",
  SUMMARISED: "sky",
  GENERATED: "emerald",
  ARCHIVED: "zinc",
  DRAFT: "zinc",
  ACTIVE: "emerald",
  COMPLETED: "violet",
  connected: "emerald",
  disconnected: "zinc",
  failed: "rose",
  configured: "sky",
  experimental: "amber",
  unavailable: "amber",
};

export function labelize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={toneByStatus[status] || "zinc"}>{labelize(status)}</Badge>;
}
