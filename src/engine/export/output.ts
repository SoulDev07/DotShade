import { useStudioStore } from "@/state/studio-store";
import { getCaptureSource } from "../capture-registry";
import { DEFAULT_COLORS } from "../defaults";
import type { RenderSettings, StyleSettings } from "../types";
import { DitherWebGLMount } from "../webgl-mount";

/** Base size for procedural patterns, which have no source resolution of their own. */
export const PROCEDURAL_BASE_SIZE = 1080;

let maxDimension: number | null = null;

/** Largest canvas edge this device's GL can render to, capped at 8192. */
export function getMaxOutputDimension(): number {
  if (maxDimension) return maxDimension;
  let max = 4096;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (gl) {
      const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
      const renderbuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
      max = Math.min(8192, viewport[0], viewport[1], renderbuffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    // Keep the conservative default.
  }
  maxDimension = max;
  return max;
}

export interface OutputSize {
  width: number;
  height: number;
  /** True when the requested size exceeded what this device can render. */
  clamped: boolean;
}

/** Output pixel size for an aspect ratio and a requested long side. Dimensions stay even (video-safe). */
export function computeOutputSize(aspect: number, longSide: number): OutputSize {
  const target = Math.max(2, Math.round(longSide));
  const long = Math.min(target, getMaxOutputDimension());
  const a = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  const width = a >= 1 ? long : long * a;
  const height = a >= 1 ? long / a : long;
  return { width: even(width), height: even(height), clamped: long < target };
}

/** What the export dialog needs to know about the current output. */
export interface ExportContext {
  settings: RenderSettings;
  /** Aspect ratio of the on-screen output; exports keep it. */
  aspect: number;
  /** Natural size of the source (px). Procedural patterns use a fixed base size. */
  sourceWidth: number;
  sourceHeight: number;
}

export function getExportContext(): ExportContext | null {
  const state = useStudioStore.getState();
  const capture = getCaptureSource();
  if (!capture) return null;

  const settings: RenderSettings = {
    ...state.style,
    ...state.frame,
    animated: state.source.animated,
  };
  const dims = state.mediaDimensions;
  const canvasAspect = capture.canvas.width / Math.max(1, capture.canvas.height);
  // With "contain" the stage already matches the media's aspect; use the exact figure.
  const aspect =
    state.frame.fit === "contain" && dims ? dims.width / Math.max(1, dims.height) : canvasAspect;
  return {
    settings,
    aspect,
    sourceWidth: dims?.width ?? PROCEDURAL_BASE_SIZE,
    sourceHeight: dims?.height ?? PROCEDURAL_BASE_SIZE,
  };
}

/**
 * A GL renderer on its own detached canvas, with no render loop. Exports draw frames on demand
 * at any resolution; the live preview is never resized or disturbed.
 */
export class OffscreenRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly mount: DitherWebGLMount;

  constructor(settings: RenderSettings, width: number, height: number) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.mount = new DitherWebGLMount(this.canvas, settings, { headless: true });
  }

  /** Draws one frame at animation time `time`. The canvas is valid until the next draw. */
  renderFrame(source: Parameters<DitherWebGLMount["renderFrame"]>[0], time = 0) {
    this.mount.renderFrame(source, time);
  }

  /** Copies the last frame into a 2D context (the GL buffer is only readable right after a draw). */
  copyTo(ctx: CanvasRenderingContext2D, width = this.canvas.width, height = this.canvas.height) {
    ctx.drawImage(this.canvas, 0, 0, width, height);
  }

  dispose() {
    this.mount.dispose();
  }
}

/** `#000000`-style fallback used to flatten transparency for formats without alpha. */
export function backgroundFor(style: StyleSettings): string {
  return style.colorBack || DEFAULT_COLORS.back;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Thrown when the user cancels an export. */
export class ExportCancelledError extends Error {
  constructor() {
    super("Export cancelled");
    this.name = "ExportCancelledError";
  }
}

export function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new ExportCancelledError();
}

export function isCancellation(err: unknown): boolean {
  return (
    err instanceof ExportCancelledError ||
    (err instanceof Error && (err.name === "AbortError" || err.name === "ConversionCanceledError"))
  );
}
