"use client";

import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { type RangedSetting, SETTING_RANGES } from "@/engine/setting-ranges";
import { cn } from "@/lib/utils";

interface SliderControlProps {
  label: string;
  setting: RangedSetting;
  value: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (val: number) => void;
  className?: string;
}

export function SliderControl({
  label,
  setting,
  value,
  unit = "",
  formatValue,
  onChange,
  className,
}: SliderControlProps) {
  const { min, max, step, default: defaultValue } = SETTING_RANGES[setting];
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState(value.toString());

  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  const percentage = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  const handleCommitEdit = () => {
    setIsEditing(false);
    const num = parseFloat(inputValue);
    if (!Number.isNaN(num)) {
      const clamped = Math.max(min, Math.min(max, num));
      onChange(clamped);
    } else {
      setInputValue(value.toString());
    }
  };

  const formattedDisplay = formatValue
    ? formatValue(value)
    : Number.isInteger(step)
      ? `${value}${unit ? ` ${unit}` : ""}`
      : `${value.toFixed(2)}${unit ? ` ${unit}` : ""}`;

  return (
    <div className={cn("space-y-1.5 select-none", className)}>
      <div className="flex items-center justify-between font-mono text-xs">
        <span className="text-fg-muted font-bold tracking-wide uppercase">{label}</span>

        <div className="flex items-center gap-1.5">
          {Math.abs(value - defaultValue) > 0.0001 && (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              className="text-fg-subtle hover:text-fg p-0.5 transition-colors"
              title={`Reset to default (${defaultValue}${unit ? ` ${unit}` : ""})`}
            >
              <ArrowCounterClockwiseIcon className="h-3 w-3" />
            </button>
          )}

          {isEditing ? (
            <input
              type="number"
              value={inputValue}
              min={min}
              max={max}
              step={step}
              autoFocus
              onChange={(e) => setInputValue(e.target.value)}
              onBlur={handleCommitEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCommitEdit();
                if (e.key === "Escape") {
                  setIsEditing(false);
                  setInputValue(value.toString());
                }
              }}
              className="border-line-strong bg-surface text-fg w-16 border px-1.5 py-0.5 text-right font-mono text-xs outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="text-fg hover:text-fg-muted font-mono text-xs font-bold tabular-nums transition-colors hover:underline"
              title="Click to edit value"
            >
              {formattedDisplay}
            </button>
          )}
        </div>
      </div>

      <div className="group relative flex h-5 w-full cursor-pointer items-center select-none">
        <div className="border-line-subtle bg-surface-sunken absolute inset-x-0 h-2 overflow-hidden border">
          <div className="pixel-progress h-full" style={{ width: `${percentage}%` }} />
        </div>

        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="relative z-10 h-full w-full cursor-ew-resize opacity-0"
        />

        <div
          className="border-surface bg-surface-inverse pointer-events-none absolute z-20 -ml-2 h-4 w-4 border shadow transition-transform duration-75 group-hover:scale-110"
          style={{ left: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
