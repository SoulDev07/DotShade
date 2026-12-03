import { memo } from "react";
import { useShallow } from "zustand/react/shallow";
import { PROCEDURAL_SHAPES, type ProceduralShape } from "@/engine/types";
import { useStudioStore } from "@/state/studio-store";
import { SectionLabel } from "../ui/SectionLabel";
import { SelectableCard } from "../ui/SelectableCard";
import { SliderControl } from "../ui/SliderControl";

const SHAPE_LABELS: Record<ProceduralShape, string> = {
  simplex: "Noise",
  warp: "Warp",
  dots: "Dots",
  waves: "Waves",
  ripple: "Ripple",
  swirl: "Swirl",
  sphere: "Sphere",
};

/** Shape, animation and speed for the generated (procedural) source. */
export const ProceduralControls = memo(function ProceduralControls() {
  const { shape, speed } = useStudioStore(
    useShallow((s) => ({ shape: s.style.proceduralShape, speed: s.style.animationSpeed })),
  );
  const animated = useStudioStore((s) => s.source.animated);
  const setStyle = useStudioStore((s) => s.setStyle);
  const setSource = useStudioStore((s) => s.setSource);

  return (
    <div className="border-line/60 space-y-3 border-t pt-2.5">
      <div className="space-y-1.5">
        <SectionLabel>Pattern</SectionLabel>
        <div className="grid grid-cols-2 gap-1.5">
          {PROCEDURAL_SHAPES.map((id) => (
            <SelectableCard
              key={id}
              selected={shape === id}
              onClick={() => setStyle({ proceduralShape: id })}
              className="px-3 py-2 text-xs font-bold"
            >
              {SHAPE_LABELS[id]}
            </SelectableCard>
          ))}
        </div>
      </div>

      <label className="bg-surface-sunken/40 border-line hover:border-line-strong flex cursor-pointer items-center justify-between border p-2.5 font-mono text-xs transition-colors">
        <span className="text-fg font-bold tracking-wide uppercase">▸ Animate</span>
        <input
          type="checkbox"
          checked={animated}
          onChange={(e) => setSource({ animated: e.target.checked })}
          className="border-line focus:ring-focus bg-surface text-fg accent-fg h-4 w-4 cursor-pointer focus:ring-offset-0"
        />
      </label>

      {animated && (
        <SliderControl
          setting="animationSpeed"
          label="Speed"
          value={speed}
          unit="×"
          onChange={(animationSpeed) => setStyle({ animationSpeed })}
        />
      )}
    </div>
  );
});
