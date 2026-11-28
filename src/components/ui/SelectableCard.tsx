import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface SelectableCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
  /** `solid` inverts the card when selected; `outline` thickens the border instead. */
  variant?: "solid" | "outline";
}

/** Palette / preset / pattern / sample cards. */
export function SelectableCard({
  selected,
  variant = "solid",
  className,
  type = "button",
  ...props
}: SelectableCardProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "btn-press ease-step border text-left font-mono transition-colors",
        selected
          ? variant === "solid"
            ? "border-line-strong bg-surface-inverse text-fg-inverse font-bold"
            : "border-line-strong bg-surface-sunken text-fg border-2"
          : "border-line bg-surface-sunken/40 text-fg hover:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}
