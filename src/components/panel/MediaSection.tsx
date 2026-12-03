import { CameraIcon, CpuIcon, ImageIcon, VideoCameraIcon } from "@phosphor-icons/react";
import { memo } from "react";
import { useShallow } from "zustand/react/shallow";
import { SAMPLE_MEDIA } from "@/engine/presets";
import { cn } from "@/lib/utils";
import { loadImageFile, loadVideoFile, toggleWebcam } from "@/state/media-actions";
import { useStudioStore } from "@/state/studio-store";
import { SelectableCard } from "../ui/SelectableCard";
import { ProceduralControls } from "./ProceduralControls";

export const MediaSection = memo(function MediaSection() {
  const source = useStudioStore(
    useShallow((st) => ({ mediaType: st.source.mediaType, mediaUrl: st.source.mediaUrl })),
  );
  const isWebcamActive = useStudioStore((st) => st.isWebcamActive);
  const setSource = useStudioStore((st) => st.setSource);

  return (
    <div className="bg-surface/40 space-y-3.5 p-3.5 sm:p-4">
      <div className="grid grid-cols-2 gap-2">
        <label className="bg-surface-sunken/50 border-line btn-press text-fg hover:bg-surface-hover flex cursor-pointer items-center justify-center gap-2 border px-3 py-2.5 font-mono text-xs font-bold transition-colors">
          <ImageIcon className="text-fg h-4 w-4" />
          <span>IMAGE</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) loadImageFile(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>

        <label className="bg-surface-sunken/50 border-line btn-press text-fg hover:bg-surface-hover flex cursor-pointer items-center justify-center gap-2 border px-3 py-2.5 font-mono text-xs font-bold transition-colors">
          <VideoCameraIcon className="text-fg h-4 w-4" />
          <span>VIDEO</span>
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) loadVideoFile(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>

        <button
          type="button"
          onClick={toggleWebcam}
          className={cn(
            "btn-press flex items-center justify-center gap-2 border px-3 py-2.5 font-mono text-xs font-bold transition-colors",
            isWebcamActive
              ? "border-line-strong bg-surface-inverse text-fg-inverse font-bold"
              : "bg-surface-sunken/50 border-line text-fg hover:bg-surface-hover",
          )}
        >
          <CameraIcon className="h-4 w-4" />
          <span>{isWebcamActive ? "STOP CAM" : "WEBCAM"}</span>
        </button>

        <button
          type="button"
          onClick={() => setSource({ mediaType: "procedural", animated: true })}
          className={cn(
            "btn-press flex items-center justify-center gap-2 border px-3 py-2.5 font-mono text-xs font-bold transition-colors",
            source.mediaType === "procedural" && !isWebcamActive
              ? "border-line-strong bg-surface-inverse text-fg-inverse font-bold"
              : "bg-surface-sunken/50 border-line text-fg hover:bg-surface-hover",
          )}
        >
          <CpuIcon className="h-4 w-4" />
          <span>PROCEDURAL</span>
        </button>
      </div>

      {source.mediaType === "procedural" && !isWebcamActive && <ProceduralControls />}

      <div className="border-line/60 space-y-2 border-t pt-2.5">
        <span className="text-fg-muted block font-mono text-xs font-bold tracking-wider uppercase">
          Quick Sample Library
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {SAMPLE_MEDIA.map((item) => {
            const isSelected = source.mediaUrl === item.url && source.mediaType === "image";
            return (
              <SelectableCard
                key={item.id}
                selected={isSelected}
                onClick={() =>
                  setSource({ mediaType: "image", mediaUrl: item.url, animated: false })
                }
                className="flex w-full items-center justify-between px-3 py-2 text-xs"
              >
                <span className="truncate">{item.name}</span>
                <span
                  className={cn(
                    "ml-2 shrink-0 border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase",
                    isSelected
                      ? "border-surface bg-fg-muted text-fg-inverse"
                      : "bg-surface-sunken border-line-subtle text-fg-subtle",
                  )}
                >
                  {item.type}
                </span>
              </SelectableCard>
            );
          })}
        </div>
      </div>
    </div>
  );
});
