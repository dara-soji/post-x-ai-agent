import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="ui-field-label">{label}</span>
      {children}
      {hint ? <span className="ui-field-hint text-xs leading-5">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...props }: ComponentPropsWithoutRef<"input">) {
  return (
    <input
      className={cn(
        "ui-field-control px-3 text-sm",
        className,
      )}
      {...props}
    />
  );
}

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<"textarea">>(
  function Textarea({ className, ...props }, ref) {
    return (
    <textarea
      ref={ref}
      className={cn(
        "ui-field-control min-h-28 px-3 py-2 text-sm",
        className,
      )}
      {...props}
    />
    );
  },
);

export function Select({ className, ...props }: ComponentPropsWithoutRef<"select">) {
  return (
    <select
      className={cn(
        "ui-field-control px-3 text-sm",
        className,
      )}
      {...props}
    />
  );
}
