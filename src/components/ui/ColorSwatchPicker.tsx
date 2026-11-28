"use client";

import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

interface ColorSwatchPickerProps {
  label: string;
  color: string;
  onChange: (hex: string) => void;
  className?: string;
}

export function ColorSwatchPicker({ label, color, onChange, className }: ColorSwatchPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      className={cn(
        "bg-surface-sunken/40 border-line hover:border-line-strong/50 flex items-center justify-between border p-2 transition-colors",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-press border-line-strong/60 relative block h-8 w-8 cursor-pointer overflow-hidden border shadow-inner"
            style={{ backgroundColor: color }}
            title={`Change ${label} color`}
          />
          <input
            ref={inputRef}
            type="color"
            aria-label={`${label} color picker`}
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="pointer-events-none absolute inset-0 h-0 w-0 cursor-pointer opacity-0"
          />
        </div>

        <div className="flex flex-col">
          <span className="text-fg font-mono text-xs font-bold tracking-wide uppercase">
            {label}
          </span>
          <span className="text-fg-subtle font-mono text-[11px] tracking-wider uppercase">
            {color}
          </span>
        </div>
      </div>

      <input
        type="text"
        aria-label={`${label} hex code`}
        value={color}
        maxLength={7}
        onChange={(e) => {
          const val = e.target.value;
          if (val.startsWith("#") && (val.length === 4 || val.length === 7)) {
            onChange(val);
          }
        }}
        className="border-line bg-surface text-fg focus:border-line-strong w-20 border px-2 py-1 text-center font-mono text-xs uppercase focus:outline-none"
      />
    </div>
  );
}

interface DualColorPickerProps {
  frontLabel?: string;
  backLabel?: string;
  colorFront: string;
  colorBack: string;
  onFrontChange: (hex: string) => void;
  onBackChange: (hex: string) => void;
  onSwap?: () => void;
  className?: string;
}

export function DualColorPicker({
  frontLabel = "Foreground",
  backLabel = "Background",
  colorFront,
  colorBack,
  onFrontChange,
  onBackChange,
  onSwap,
  className,
}: DualColorPickerProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative">
        <div className="space-y-1.5">
          <ColorSwatchPicker label={backLabel} color={colorBack} onChange={onBackChange} />
          <ColorSwatchPicker label={frontLabel} color={colorFront} onChange={onFrontChange} />
        </div>

        {onSwap && (
          <button
            type="button"
            onClick={onSwap}
            className="bg-surface-sunken border-line text-fg btn-press hover:bg-surface-hover hover:text-fg absolute top-1/2 right-3 z-10 -translate-y-1/2 border p-2 shadow-md transition-colors"
            title="Swap foreground & background colors"
          >
            <ArrowsLeftRightIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
