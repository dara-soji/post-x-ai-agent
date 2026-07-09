import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="ui-card motion-pop border-dashed px-6 py-10 text-center">
      <div className="mx-auto mb-4 h-10 w-10 rounded-md border border-zinc-200 bg-zinc-50" />
      <p className="text-sm font-semibold text-zinc-950">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
