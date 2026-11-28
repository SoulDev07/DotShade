import { CaretDownIcon, CaretRightIcon } from "@phosphor-icons/react";
import type React from "react";
import { memo } from "react";

export interface SectionHeaderProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  isOpen: boolean;
  onToggle: () => void;
}

export const SectionHeader = memo(function SectionHeader({
  title,
  icon: Icon,
  isOpen,
  onToggle,
}: SectionHeaderProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="border-line btn-press group bg-surface-raised hover:bg-surface-sunken flex w-full items-center justify-between border-y px-4 py-2.5 text-left transition-colors select-none"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon className="text-fg-muted group-hover:text-fg h-4 w-4 shrink-0 transition-colors" />
        <span className="text-fg truncate font-mono text-xs font-bold tracking-wider uppercase sm:text-[13px]">
          {title}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isOpen ? (
          <CaretDownIcon className="text-fg-subtle group-hover:text-fg h-4 w-4 transition-colors" />
        ) : (
          <CaretRightIcon className="text-fg-subtle group-hover:text-fg h-4 w-4 transition-colors" />
        )}
      </div>
    </button>
  );
});
