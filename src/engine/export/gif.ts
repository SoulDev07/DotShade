import { DEFAULT_COLORS } from "../defaults";
import { createGifEncoder } from "../gif-client";
import type { MountSource } from "../mount-types";
import type { RenderSettings, StyleSettings } from "../types";
import { OffscreenRenderer, throwIfAborted } from "./output";

/** The fixed palette for a colour mode, or `null` to quantize once from the first frame. */
export function getGifPalette(s: StyleSettings): string[] | null {
  switch (s.colorMode) {
    case "palette":
      return s.palette.length > 0 ? s.palette : [DEFAULT_COLORS.back, DEFAULT_COLORS.front];
    case "duotone":
      return [s.colorBack, s.colorFront];
    case "paper":
      return [s.colorBack, s.colorFront, s.colorHighlight];
    case "grayscale":
      return [DEFAULT_COLORS.back, DEFAULT_COLORS.front];
    default:
      return null;
  }
}

export type GifSource =
  /** Fixed time steps: frame `i` is rendered at `i / fps`. */
  | { kind: "procedural" }
  /** An uploaded clip, decoded at exact timestamps starting at `start` seconds. */
  | { kind: "video"; file: Blob; start: number }
  /** A live element (webcam), captured in real time. */
  | { kind: "live"; element: MountSource };

export interface GifExportOptions {
  settings: RenderSettings;
  source: GifSource;
  width: number;
  height: number;
  frames: number;
  fps: number;
  signal: AbortSignal;
  /** 0..1 */
  onProgress: (progress: number) => void;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function exportGif(opts: GifExportOptions): Promise<Blob> {
  const { settings, source, width, height, frames, fps, signal, onProgress } = opts;
  const delayMs = Math.round(1000 / fps);
  const step = 1 / fps;

  const renderer = new OffscreenRenderer(settings, width, height);
  const readback = document.createElement("canvas");
  readback.width = width;
  readback.height = height;
  const ctx = readback.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not create a 2D context for GIF capture");

  const encoder = await createGifEncoder(width, height, getGifPalette(settings));
  let disposeInput: (() => void) | null = null;

  const addFrame = (index: number) => {
    ctx.clearRect(0, 0, width, height);
    renderer.copyTo(ctx);
    encoder.addFrame(ctx.getImageData(0, 0, width, height), delayMs);
    onProgress((index + 1) / frames);
  };

  try {
    if (source.kind === "procedural") {
      for (let i = 0; i < frames; i++) {
        throwIfAborted(signal);
        renderer.renderFrame(null, i * step * settings.animationSpeed);
        addFrame(i);
        // Let the progress UI and the encoder worker breathe; this is not a timing source.
        if (i % 4 === 3) await sleep(0);
      }
    } else if (source.kind === "video") {
      const mb = await import("mediabunny");
      const input = new mb.Input({
        source: new mb.BlobSource(source.file),
        formats: mb.ALL_FORMATS,
      });
      disposeInput = () => input.dispose();
      const track = await input.getPrimaryVideoTrack();
      if (!track) throw new Error("This file has no video track.");
      const sink = new mb.CanvasSink(track);
      const duration = await input.computeDuration();
      const last = Math.max(0, duration - step);
      const timestamps = Array.from({ length: frames }, (_, i) =>
        Math.min(last, source.start + i * step),
      );

      let i = 0;
      for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
        throwIfAborted(signal);
        if (wrapped) {
          renderer.renderFrame(wrapped.canvas, 0);
          addFrame(i);
        }
        i++;
      }
    } else {
      // Live capture can't be sped up: one frame per interval.
      for (let i = 0; i < frames; i++) {
        throwIfAborted(signal);
        renderer.renderFrame(source.element, 0);
        addFrame(i);
        await sleep(delayMs);
      }
    }

    throwIfAborted(signal);
    return await encoder.finish();
  } finally {
    disposeInput?.();
    encoder.dispose();
    renderer.dispose();
  }
}
