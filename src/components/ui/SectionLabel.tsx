import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function SectionLabel({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "text-fg-muted block font-mono text-xs font-bold tracking-wider uppercase",
        className,
      )}
      {...props}
    />
  );
}
