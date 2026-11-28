import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "border-line bg-surface-sunken text-fg-muted border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase",
        className,
      )}
      {...props}
    />
  );
}
