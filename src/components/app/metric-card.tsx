import type { ReactNode } from "react";

export function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: number | string;
  detail: string;
  icon?: ReactNode;
}) {
  return (
    <div className="ui-card motion-pop p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase text-zinc-500">{label}</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-zinc-950">{value}</p>
        </div>
        {icon ? <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2 text-zinc-500">{icon}</div> : null}
      </div>
      <p className="mt-3 text-sm text-zinc-500">{detail}</p>
    </div>
  );
}
