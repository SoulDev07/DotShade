import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "btn-press ease-step inline-flex items-center justify-center gap-1.5 border font-mono font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
  {
    variants: {
      variant: {
        primary:
          "border-line-strong bg-surface-inverse text-fg-inverse shadow-hard hover:bg-fg-muted",
        secondary:
          "border-line bg-surface-sunken text-fg hover:border-line-strong hover:bg-surface-hover",
        ghost: "text-fg-subtle hover:border-line hover:text-fg border-transparent",
        outline: "border-line text-fg-muted hover:border-line-strong hover:text-fg bg-transparent",
      },
      size: {
        xs: "px-2 py-0.5 text-[11px]",
        sm: "px-2.5 py-1 text-xs",
        md: "px-3 py-2 text-xs",
      },
      iconOnly: { true: "p-1.5", false: "" },
    },
    defaultVariants: { variant: "secondary", size: "sm", iconOnly: false },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  iconOnly,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, iconOnly }), className)}
      {...props}
    />
  );
}

export function IconButton(props: Omit<ButtonProps, "iconOnly">) {
  return <Button variant="ghost" {...props} iconOnly />;
}
