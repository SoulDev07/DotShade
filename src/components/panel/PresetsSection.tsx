import { CheckIcon, DiceFiveIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { memo, useMemo, useState } from "react";
import { toast } from "sonner";
import { getPresetSwatches, PRESET_CATEGORIES, PRESETS } from "@/engine/presets";
import { cn } from "@/lib/utils";
import { useStudioStore } from "@/state/studio-store";
import { applyStyleCode } from "@/state/style-url";
import { Button } from "../ui/Button";
import { SelectableCard } from "../ui/SelectableCard";
import { ToggleChip } from "../ui/ToggleChip";

export const PresetsSection = memo(function PresetsSection() {
  const activePresetId = useStudioStore((st) => st.activePresetId);
  const applyPreset = useStudioStore((st) => st.applyPreset);

  const [presetCategory, setPresetCategory] = useState<string>("all");
  const [presetSearch, setPresetSearch] = useState<string>("");

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of PRESETS) counts[p.category] = (counts[p.category] ?? 0) + 1;
    return counts;
  }, []);

  const filteredPresets = useMemo(() => {
    const query = presetSearch.trim().toLowerCase();
    return PRESETS.filter((preset) => {
      if (presetCategory !== "all" && preset.category !== presetCategory) return false;
      return (
        !query ||
        preset.name.toLowerCase().includes(query) ||
        preset.desc.toLowerCase().includes(query) ||
        preset.category.toLowerCase().includes(query)
      );
    });
  }, [presetCategory, presetSearch]);

  const [styleCode, setStyleCode] = useState("");
  const handleApplyCode = () => {
    if (applyStyleCode(styleCode)) {
      setStyleCode("");
      toast.success("Style applied");
    } else {
      toast.error("That style code is empty or invalid.");
    }
  };

  return (
    <div className="bg-surface/40 space-y-3.5 p-3.5 sm:p-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={styleCode}
          onChange={(e) => setStyleCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleApplyCode();
          }}
          placeholder="Apply style code or link"
          aria-label="Style code or link"
          className="border-line bg-surface text-fg placeholder:text-fg-subtle focus:border-line-strong w-full border px-2.5 py-2 font-mono text-xs transition-colors focus:outline-none"
        />
        <Button variant="secondary" size="md" onClick={handleApplyCode} className="shrink-0">
          APPLY
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="text-fg-subtle pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <input
            type="text"
            value={presetSearch}
            onChange={(e) => setPresetSearch(e.target.value)}
            placeholder="Search presets (Game Boy, 1-Bit...)"
            className="border-line bg-surface text-fg placeholder:text-fg-subtle focus:border-line-strong w-full border py-2 pr-8 pl-9 font-mono text-xs transition-colors focus:outline-none"
          />
          {presetSearch && (
            <button
              type="button"
              onClick={() => setPresetSearch("")}
              className="text-fg-subtle hover:text-fg absolute top-1/2 right-2 -translate-y-1/2 p-0.5"
              title="Clear search"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            applyPreset(PRESETS[Math.floor(Math.random() * PRESETS.length)].id);
          }}
          className="bg-surface-sunken/60 border-line btn-press text-fg-muted hover:border-fg-subtle hover:bg-surface-hover hover:text-fg flex shrink-0 items-center gap-1.5 border px-2.5 py-2 font-mono text-xs font-bold transition-colors"
          title="Apply random curated preset"
        >
          <DiceFiveIcon className="text-fg h-3.5 w-3.5" />
          <span className="hidden sm:inline">RANDOM</span>
        </button>
      </div>

      <div className="flex scrollbar-none items-center gap-1.5 overflow-x-auto pb-1">
        {PRESET_CATEGORIES.map((cat) => {
          const isSelected = presetCategory === cat.id;
          const count = cat.id === "all" ? PRESETS.length : categoryCounts[cat.id];
          return (
            <ToggleChip
              key={cat.id}
              selected={isSelected}
              onClick={() => setPresetCategory(cat.id)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap"
            >
              <span>{cat.label}</span>
              <span
                className={cn(
                  "px-1 text-[10px] font-bold",
                  isSelected ? "text-fg-inverse/80" : "text-fg-subtle",
                )}
              >
                {count}
              </span>
            </ToggleChip>
          );
        })}
      </div>

      <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1 sm:max-h-72">
        {filteredPresets.map((preset) => {
          const isCurrent = activePresetId === preset.id;

          return (
            <SelectableCard
              key={preset.id}
              selected={isCurrent}
              variant="outline"
              onClick={() => applyPreset(preset.id)}
              className="group relative flex w-full flex-col gap-1.5 p-2.5"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "truncate font-mono text-xs font-bold transition-colors",
                      isCurrent ? "text-fg" : "text-fg group-hover:text-fg",
                    )}
                  >
                    {preset.name}
                  </span>
                  <span className="bg-surface-sunken border-line text-fg-muted shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase">
                    {preset.category}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isCurrent && <CheckIcon className="text-fg h-4 w-4 shrink-0 font-bold" />}
                  <div className="border-line flex h-3 w-16 overflow-hidden border">
                    {getPresetSwatches(preset).map((c, i) => (
                      <div key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
              </div>
              <span className="text-fg-subtle line-clamp-1 font-mono text-[11px]">
                {preset.desc}
              </span>
            </SelectableCard>
          );
        })}

        {filteredPresets.length === 0 && (
          <div className="border-line text-fg-subtle space-y-1.5 border border-dashed p-4 text-center font-mono text-xs">
            <p>No presets found matching "{presetSearch}"</p>
            <button
              type="button"
              onClick={() => {
                setPresetSearch("");
                setPresetCategory("all");
              }}
              className="text-fg text-xs font-bold hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
});
