import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface ToggleChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
}

/** Small toggle button; the one place the "selected = inverted" style is defined. */
export function ToggleChip({ selected, className, type = "button", ...props }: ToggleChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "btn-press ease-step border font-mono transition-colors",
        selected
          ? "border-line-strong bg-surface-inverse text-fg-inverse font-bold"
          : "border-line bg-surface-sunken/40 text-fg-muted hover:border-line-strong hover:text-fg",
        className,
      )}
      {...props}
    />
  );
}
