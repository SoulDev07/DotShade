import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("shadow-hard-lg border-line-strong bg-surface border-2", className)}
      {...props}
    />
  );
}

export function Overlay({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("bg-overlay fixed inset-0", className)} {...props} />;
}
