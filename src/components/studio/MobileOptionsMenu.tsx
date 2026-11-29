import {
  ArrowCounterClockwiseIcon,
  CornersInIcon,
  CornersOutIcon,
  DotsThreeVerticalIcon,
  ShareNetworkIcon,
} from "@phosphor-icons/react";
import { memo, useState } from "react";
import { cn } from "@/lib/utils";
import { copyShareLink, resetStudio } from "@/state/media-actions";
import { useStudioStore } from "@/state/studio-store";

interface MobileOptionsMenuProps {
  isFullscreen: boolean;
  toggleFullscreen: () => void;
}

export const MobileOptionsMenu = memo(function MobileOptionsMenu({
  isFullscreen,
  toggleFullscreen,
}: MobileOptionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const fit = useStudioStore((s) => s.frame.fit);
  const zoom = useStudioStore((s) => s.zoom);
  const mediaDimensions = useStudioStore((s) => s.mediaDimensions);
  const setFrame = useStudioStore((s) => s.setFrame);
  const setZoom = useStudioStore((s) => s.setZoom);

  return (
    <div className="relative xl:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={cn(
          "btn-press flex items-center justify-center border p-1.5 transition-colors",
          isOpen
            ? "border-line-strong bg-surface-inverse text-fg-inverse font-bold"
            : "bg-surface-sunken hover:bg-surface-sunken/80 border-line text-fg-subtle hover:text-fg",
        )}
        title="More Studio Tools"
      >
        <DotsThreeVerticalIcon className="h-4 w-4" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="modal-enter border-line-strong bg-surface shadow-hard-lg absolute top-full right-0 z-50 mt-1.5 flex w-52 flex-col gap-2 border-2 p-2.5">
            <div className="border-line-subtle text-fg-subtle flex items-center justify-between border-b pb-1 font-mono text-[10px] font-bold tracking-widest uppercase">
              <span>OPTIONS</span>
              {mediaDimensions && (
                <span className="text-fg-muted text-[9px]">
                  {mediaDimensions.width}×{mediaDimensions.height}px
                </span>
              )}
            </div>

            <div className="flex items-center justify-between font-mono text-xs">
              <span className="text-fg-muted text-[11px]">Framing</span>
              <div className="border-line bg-surface-sunken flex border">
                {(
                  [
                    ["contain", "FIT"],
                    ["cover", "FILL"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setFrame({ fit: value });
                      setIsOpen(false);
                    }}
                    className={cn(
                      "px-2 py-0.5 font-mono text-[10px]",
                      fit === value
                        ? "bg-surface-inverse text-fg-inverse font-bold"
                        : "text-fg-subtle",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-xs">
              <span className="text-fg-muted text-[11px]">Zoom</span>
              <div className="border-line bg-surface-sunken flex items-center gap-1 border px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  className="text-fg-subtle hover:text-fg px-1 text-xs"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="text-fg text-[10px] font-bold"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                  className="text-fg-subtle hover:text-fg px-1 text-xs"
                >
                  +
                </button>
              </div>
            </div>

            <div className="border-line-subtle flex flex-col gap-1 border-t pt-1.5">
              <button
                type="button"
                onClick={() => {
                  copyShareLink();
                  setIsOpen(false);
                }}
                className="border-line bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg flex w-full items-center justify-between border px-2 py-1.5 font-mono text-[11px]"
              >
                <span>SHARE STYLE</span>
                <ShareNetworkIcon className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  resetStudio();
                  setIsOpen(false);
                }}
                className="border-line bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg flex w-full items-center justify-between border px-2 py-1.5 font-mono text-[11px]"
              >
                <span>RESET ALL</span>
                <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleFullscreen();
                  setIsOpen(false);
                }}
                className="border-line bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg flex w-full items-center justify-between border px-2 py-1.5 font-mono text-[11px]"
              >
                <span>{isFullscreen ? "EXIT FULLSCREEN" : "FULLSCREEN"}</span>
                {isFullscreen ? (
                  <CornersInIcon className="h-3.5 w-3.5" />
                ) : (
                  <CornersOutIcon className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
});
