import { cn } from "@/lib/utils";

interface PixelProgressProps {
  /** 0..100 */
  value: number;
  className?: string;
}

export function PixelProgress({ value, className }: PixelProgressProps) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("border-line-subtle bg-surface-sunken h-2 overflow-hidden border", className)}
    >
      <div
        className="pixel-progress h-full"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
