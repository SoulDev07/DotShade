"use client";

import {
  CopyIcon,
  DownloadSimpleIcon,
  FilmStripIcon,
  ImageIcon,
  VideoCameraIcon,
  XIcon,
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getCaptureSource } from "@/engine/capture-registry";
import { exportGif, type GifSource } from "@/engine/export/gif";
import {
  computeOutputSize,
  downloadBlob,
  getExportContext,
  isCancellation,
} from "@/engine/export/output";
import { renderStill } from "@/engine/export/still";
import {
  exportProceduralVideo,
  exportVideoFile,
  recordLiveCanvas,
  type VideoFormat,
} from "@/engine/export/video";
import type { SnapshotType } from "@/engine/mount-types";
import { cn } from "@/lib/utils";
import { useStudioStore } from "@/state/studio-store";
import { Button } from "./ui/Button";
import { PixelProgress } from "./ui/PixelProgress";
import { SectionLabel } from "./ui/SectionLabel";
import { ToggleChip } from "./ui/ToggleChip";

type Tab = "image" | "video" | "gif";
type ImageFormat = "png" | "webp" | "jpeg";
type SourceKind = "still" | "video" | "webcam" | "procedural";

const IMAGE_MIME: Record<ImageFormat, SnapshotType> = {
  png: "image/png",
  webp: "image/webp",
  jpeg: "image/jpeg",
};

/** H.264 level limits make anything above 4K a gamble. */
const MAX_VIDEO_DIMENSION = 4096;

interface ChoiceProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}

function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
}: ChoiceProps<T>) {
  return (
    <div>
      <SectionLabel className="mb-1.5 text-[11px]">{label}</SectionLabel>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => (
          <ToggleChip
            key={option.value}
            selected={value === option.value}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className="flex flex-col items-center px-2 py-2 text-xs disabled:opacity-40"
          >
            <span className="font-bold uppercase">{option.label}</span>
            {option.hint && <span className="text-[9px] opacity-75">{option.hint}</span>}
          </ToggleChip>
        ))}
      </div>
    </div>
  );
}

function Readout({ children }: { children: ReactNode }) {
  return (
    <div className="border-line-subtle bg-surface-sunken text-fg-muted border px-2.5 py-1.5 font-mono text-[11px]">
      {children}
    </div>
  );
}

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const ditherType = useStudioStore((st) => st.style.ditherType);
  const engine = useStudioStore((st) => st.style.engine);
  const fit = useStudioStore((st) => st.frame.fit);
  const mediaDimensions = useStudioStore((st) => st.mediaDimensions);
  const mediaType = useStudioStore((st) => st.source.mediaType);
  const animated = useStudioStore((st) => st.source.animated);
  const isWebcamActive = useStudioStore((st) => st.isWebcamActive);

  const kind: SourceKind = isWebcamActive
    ? "webcam"
    : mediaType === "video"
      ? "video"
      : mediaType === "procedural" && animated
        ? "procedural"
        : "still";
  const isMotion = kind !== "still";
  // The diffusion engine only works on a decoded still image.
  const motionUnavailable = isMotion && engine === "cpu";

  const tabs = useMemo(() => {
    if (isMotion && !motionUnavailable) {
      return [
        { id: "video" as const, label: "VIDEO", icon: VideoCameraIcon },
        { id: "gif" as const, label: "GIF", icon: FilmStripIcon },
        { id: "image" as const, label: "FRAME", icon: ImageIcon },
      ];
    }
    return [{ id: "image" as const, label: "IMAGE", icon: ImageIcon }];
  }, [isMotion, motionUnavailable]);

  const [activeTab, setActiveTab] = useState<Tab>("image");
  const [imageFormat, setImageFormat] = useState<ImageFormat>("png");
  const [imageScale, setImageScale] = useState(1);
  const [videoFormat, setVideoFormat] = useState<VideoFormat>("mp4");
  const [videoScale, setVideoScale] = useState(1);
  /** Seconds; 0 means the whole clip (uploaded video only). */
  const [videoSeconds, setVideoSeconds] = useState(5);
  const [gifFrames, setGifFrames] = useState(30);
  const [gifFps, setGifFps] = useState(15);
  const [gifSize, setGifSize] = useState(480);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(isMotion && !motionUnavailable ? "video" : "image");
    } else {
      // Closing the dialog also stops whatever it was exporting.
      abortRef.current?.abort();
    }
  }, [isOpen, isMotion, motionUnavailable]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Webcam capture is real-time WebM only; a whole-clip range needs a file.
  const effectiveFormat: VideoFormat = kind === "webcam" ? "webm" : videoFormat;
  const effectiveSeconds = kind === "video" ? videoSeconds : videoSeconds || 5;

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the output geometry changes
  const exportCtx = useMemo(
    () => (isOpen ? getExportContext() : null),
    [isOpen, mediaDimensions, fit, kind, engine],
  );

  const sourceLong = exportCtx ? Math.max(exportCtx.sourceWidth, exportCtx.sourceHeight) : 1080;
  const imageSize = exportCtx ? computeOutputSize(exportCtx.aspect, sourceLong * imageScale) : null;
  const videoSize = exportCtx
    ? computeOutputSize(exportCtx.aspect, Math.min(MAX_VIDEO_DIMENSION, sourceLong * videoScale))
    : null;
  const gifDims = exportCtx ? computeOutputSize(exportCtx.aspect, gifSize) : null;

  if (!isOpen) return null;

  const run = async (
    task: (
      signal: AbortSignal,
      onProgress: (p: number) => void,
    ) => Promise<{
      message: string;
      description?: string;
      /** Omit when the result went somewhere other than a download (the clipboard). */
      file?: { blob: Blob; filename: string };
    }>,
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setProgress(0);
    try {
      const { file, message, description } = await task(controller.signal, (p) =>
        setProgress(Math.round(p * 100)),
      );
      if (controller.signal.aborted) return;
      if (file) downloadBlob(file.blob, file.filename);
      toast.success(message, { description });
    } catch (err) {
      if (isCancellation(err)) {
        toast.info("Export cancelled");
      } else {
        console.error("Export failed:", err);
        toast.error(err instanceof Error ? err.message : "Export failed.");
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setBusy(false);
      setProgress(0);
    }
  };

  const name = (ext: string) => `dotshade-${ditherType}-${Date.now()}.${ext}`;

  const renderCurrentStill = async (type: SnapshotType) => {
    const ctx = getExportContext();
    if (!ctx) throw new Error("Nothing to export yet.");
    const size = computeOutputSize(
      ctx.aspect,
      Math.max(ctx.sourceWidth, ctx.sourceHeight) * imageScale,
    );
    const time = getCaptureSource()?.getTime() ?? 0;
    return { blob: await renderStill(ctx, size.width, size.height, type, 0.95, time), size };
  };

  const handleDownloadImage = () =>
    run(async () => {
      const { blob, size } = await renderCurrentStill(IMAGE_MIME[imageFormat]);
      return {
        file: { blob, filename: name(imageFormat) },
        message: "Image exported",
        description: `${size.width} × ${size.height} ${imageFormat.toUpperCase()}`,
      };
    });

  const handleCopyImage = () =>
    run(async () => {
      if (!navigator.clipboard || !window.ClipboardItem) {
        throw new Error("Copying images isn't supported in this browser.");
      }
      const { blob, size } = await renderCurrentStill("image/png");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return {
        message: "Image copied to clipboard",
        description: `${size.width} × ${size.height}`,
      };
    });

  const handleExportVideo = () =>
    run(async (signal, onProgress) => {
      const ctx = getExportContext();
      if (!ctx) throw new Error("Nothing to export yet.");
      const size = computeOutputSize(
        ctx.aspect,
        Math.min(MAX_VIDEO_DIMENSION, Math.max(ctx.sourceWidth, ctx.sourceHeight) * videoScale),
      );
      const base = {
        settings: ctx.settings,
        width: size.width,
        height: size.height,
        signal,
        onProgress,
      };
      const live = getCaptureSource()?.getSource() ?? null;

      if (kind === "webcam") {
        const canvas = getCaptureSource()?.canvas;
        if (!canvas) throw new Error("Nothing to record yet.");
        const blob = await recordLiveCanvas({
          canvas,
          seconds: effectiveSeconds,
          signal,
          onProgress,
        });
        return {
          file: { blob, filename: name("webm") },
          message: "Webcam clip exported",
          description: `${effectiveSeconds}s WebM, recorded live`,
        };
      }

      if (kind === "video") {
        const video = live instanceof HTMLVideoElement ? live : null;
        const url = useStudioStore.getState().source.mediaUrl;
        const file = await fetch(url).then((r) => r.blob());
        const start = videoSeconds > 0 ? (video?.currentTime ?? 0) : 0;
        const blob = await exportVideoFile({
          ...base,
          format: effectiveFormat,
          file,
          trim: videoSeconds > 0 ? { start, end: start + videoSeconds } : undefined,
        });
        return {
          file: { blob, filename: name(effectiveFormat) },
          message: "Video exported",
          description: `${size.width} × ${size.height}, every frame re-rendered, audio kept`,
        };
      }

      const blob = await exportProceduralVideo({
        ...base,
        format: effectiveFormat,
        seconds: effectiveSeconds,
      });
      return {
        file: { blob, filename: name(effectiveFormat) },
        message: "Video exported",
        description: `${effectiveSeconds}s ${effectiveFormat.toUpperCase()} at ${size.width} × ${size.height}`,
      };
    });

  const handleExportGif = () =>
    run(async (signal, onProgress) => {
      const ctx = getExportContext();
      if (!ctx) throw new Error("Nothing to export yet.");
      const size = computeOutputSize(ctx.aspect, gifSize);
      const live = getCaptureSource()?.getSource() ?? null;

      let source: GifSource;
      if (kind === "webcam" && live) {
        source = { kind: "live", element: live };
      } else if (kind === "video") {
        const url = useStudioStore.getState().source.mediaUrl;
        const file = await fetch(url).then((r) => r.blob());
        source = {
          kind: "video",
          file,
          start: live instanceof HTMLVideoElement ? live.currentTime : 0,
        };
      } else {
        source = { kind: "procedural" };
      }

      const blob = await exportGif({
        settings: ctx.settings,
        source,
        width: size.width,
        height: size.height,
        frames: gifFrames,
        fps: gifFps,
        signal,
        onProgress,
      });
      return {
        file: { blob, filename: name("gif") },
        message: "GIF exported",
        description: `${gifFrames} frames @ ${gifFps}fps, ${size.width} × ${size.height}`,
      };
    });

  const cancel = () => abortRef.current?.abort();

  const sizeReadout = (size: ReturnType<typeof computeOutputSize> | null) =>
    size && (
      <Readout>
        OUTPUT {size.width} × {size.height} PX
        {size.clamped && " · LIMITED BY THIS DEVICE"}
      </Readout>
    );

  const progressPanel = (label: string) =>
    busy && (
      <div className="border-line-subtle bg-surface-sunken space-y-1.5 border p-3">
        <div className="flex justify-between font-mono text-xs">
          <span className="text-fg font-bold">{label}</span>
          <span className="text-fg-muted tabular-nums">{progress}%</span>
        </div>
        <PixelProgress value={progress} />
      </div>
    );

  const actionRow = (label: string, icon: ReactNode, onClick: () => void, disabled = false) =>
    busy ? (
      <Button variant="secondary" size="md" onClick={cancel} className="w-full">
        <XIcon className="h-4 w-4" />
        CANCEL EXPORT
      </Button>
    ) : (
      <Button
        variant="primary"
        size="md"
        onClick={onClick}
        disabled={disabled || !exportCtx}
        className="w-full"
      >
        {icon}
        {label}
      </Button>
    );

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="bg-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backdropFilter: "none" }}
    >
      <div className="modal-enter shadow-hard-lg border-line-strong bg-surface relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden border-2">
        <div className="border-line bg-surface-sunken/60 flex shrink-0 items-center justify-between border-b px-3.5 py-2.5 sm:px-4 sm:py-3">
          <span className="text-fg font-mono text-xs font-bold tracking-wider uppercase">
            ▓ EXPORT
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-press text-fg-subtle hover:border-line-subtle hover:text-fg border border-transparent p-1 transition-colors"
            title={busy ? "Close and cancel (Esc)" : "Close (Esc)"}
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {tabs.length > 1 && (
          <div className="border-line bg-surface-raised flex shrink-0 border-b">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  disabled={busy}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "btn-press flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-2 font-mono text-[11px] transition-colors disabled:opacity-50",
                    isActive
                      ? "border-line-strong bg-surface-sunken text-fg font-bold"
                      : "text-fg-subtle hover:text-fg border-transparent",
                  )}
                >
                  <Icon className={cn("h-3.5 w-3.5", isActive ? "text-fg" : "text-fg-subtle")} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3.5 sm:p-4">
          {motionUnavailable && (
            <Readout>
              DIFFUSION HANDLES STILL IMAGES ONLY. SWITCH THE DITHER METHOD TO ORDERED TO EXPORT
              VIDEO, GIF OR PATTERNS.
            </Readout>
          )}

          {activeTab === "image" && (
            <div className="space-y-4">
              <Choice
                label="File Format"
                value={imageFormat}
                disabled={busy}
                onChange={setImageFormat}
                options={[
                  { value: "png", label: ".PNG", hint: "Lossless" },
                  { value: "webp", label: ".WEBP", hint: "Modern" },
                  { value: "jpeg", label: ".JPEG", hint: "Universal" },
                ]}
              />
              <Choice
                label="Resolution"
                value={imageScale}
                disabled={busy}
                onChange={setImageScale}
                options={[
                  { value: 1, label: "1×", hint: "SOURCE" },
                  { value: 2, label: "2×", hint: "DETAIL" },
                  { value: 4, label: "4×", hint: "PRINT" },
                ]}
              />
              {sizeReadout(imageSize)}

              {progressPanel("Rendering...")}

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <div className="flex-1">
                  {actionRow(
                    `DOWNLOAD .${imageFormat.toUpperCase()}`,
                    <DownloadSimpleIcon className="h-4 w-4" />,
                    handleDownloadImage,
                    motionUnavailable,
                  )}
                </div>
                {!busy && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleCopyImage}
                    disabled={motionUnavailable}
                    title="Copy directly to clipboard"
                  >
                    <CopyIcon className="h-4 w-4" />
                    COPY
                  </Button>
                )}
              </div>
            </div>
          )}

          {activeTab === "video" && isMotion && !motionUnavailable && (
            <div className="space-y-4">
              {kind !== "webcam" && (
                <Choice
                  label="Format"
                  value={videoFormat}
                  disabled={busy}
                  onChange={setVideoFormat}
                  options={[
                    { value: "mp4", label: "MP4", hint: "H.264" },
                    { value: "webm", label: "WEBM", hint: "VP9" },
                  ]}
                />
              )}
              <Choice
                label={kind === "video" ? "Range (from playhead)" : "Duration"}
                value={effectiveSeconds}
                disabled={busy}
                onChange={setVideoSeconds}
                options={[
                  ...(kind === "video" ? [{ value: 0, label: "FULL", hint: "WHOLE CLIP" }] : []),
                  { value: 3, label: "3S" },
                  { value: 5, label: "5S" },
                  { value: 10, label: "10S" },
                ]}
              />
              {kind !== "webcam" && (
                <Choice
                  label="Resolution"
                  value={videoScale}
                  disabled={busy}
                  onChange={setVideoScale}
                  options={[
                    { value: 0.5, label: "HALF" },
                    { value: 1, label: "FULL" },
                  ]}
                />
              )}
              {kind !== "webcam" && sizeReadout(videoSize)}
              <Readout>
                {kind === "webcam"
                  ? "WEBCAM IS CAPTURED LIVE, IN REAL TIME, AS WEBM."
                  : kind === "video"
                    ? "EVERY FRAME IS RE-RENDERED AND THE AUDIO IS KEPT. IT DOESN'T NEED TO PLAY BACK."
                    : "FRAMES ARE RENDERED AT EXACT TIME STEPS, NOT CAPTURED LIVE."}
              </Readout>

              {progressPanel(busy ? `Encoding ${effectiveFormat.toUpperCase()}...` : "")}
              {actionRow(
                `EXPORT ${effectiveFormat.toUpperCase()}`,
                <VideoCameraIcon className="h-4 w-4" />,
                handleExportVideo,
              )}
            </div>
          )}

          {activeTab === "gif" && isMotion && !motionUnavailable && (
            <div className="space-y-4">
              <Choice
                label="Frames"
                value={gifFrames}
                disabled={busy}
                onChange={setGifFrames}
                options={[15, 30, 45, 60].map((n) => ({ value: n, label: String(n) }))}
              />
              <Choice
                label="Frame Rate"
                value={gifFps}
                disabled={busy}
                onChange={setGifFps}
                options={[10, 15, 24].map((n) => ({ value: n, label: `${n} FPS` }))}
              />
              <Choice
                label="Size (long side)"
                value={gifSize}
                disabled={busy}
                onChange={setGifSize}
                options={[320, 480, 640, 800].map((n) => ({ value: n, label: `${n}PX` }))}
              />
              {sizeReadout(gifDims)}
              {kind === "video" && <Readout>STARTS AT THE CURRENT PLAYHEAD.</Readout>}

              {progressPanel("Encoding GIF...")}
              {actionRow(
                "EXPORT ANIMATED GIF",
                <FilmStripIcon className="h-4 w-4" />,
                handleExportGif,
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
