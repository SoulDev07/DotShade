import { useStudioStore } from "@/state/studio-store";
import { getCaptureSource } from "../capture-registry";
import type { RenderSettings, StyleSettings } from "../types";
import { DitherWebGLMount } from "../webgl-mount";

export const PROCEDURAL_BASE_SIZE = 1080;

let maxDimension: number | null = null;

export function getMaxOutputDimension(): number {
  if (maxDimension) return maxDimension;
  let max = 4096;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (gl) {
      const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
      const renderbuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
      // Hardware clamp across viewport and renderbuffer allocation limits
      max = Math.min(8192, viewport[0], viewport[1], renderbuffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    // Retain conservative baseline when WebGL probe is unavailable
  }
  maxDimension = max;
  return max;
}

export interface OutputSize {
  width: number;
  height: number;
  clamped: boolean;
}

export function computeOutputSize(aspect: number, longSide: number): OutputSize {
  const target = Math.max(2, Math.round(longSide));
  const long = Math.min(target, getMaxOutputDimension());
  const a = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  // Enforce even dimensions required by video codec macroblock partitioning
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  const width = a >= 1 ? long : long * a;
  const height = a >= 1 ? long / a : long;
  return { width: even(width), height: even(height), clamped: long < target };
}

export interface ExportContext {
  settings: RenderSettings;
  aspect: number;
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
  // In contain mode, respect source aspect ratio to prevent letterbox distortion
  const aspect =
    state.frame.fit === "contain" && dims ? dims.width / Math.max(1, dims.height) : canvasAspect;
  return {
    settings,
    aspect,
    sourceWidth: dims?.width ?? PROCEDURAL_BASE_SIZE,
    sourceHeight: dims?.height ?? PROCEDURAL_BASE_SIZE,
  };
}

export class OffscreenRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly mount: DitherWebGLMount;

  constructor(settings: RenderSettings, width: number, height: number) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.mount = new DitherWebGLMount(this.canvas, settings, { headless: true });
  }

  renderFrame(source: Parameters<DitherWebGLMount["renderFrame"]>[0], time = 0) {
    this.mount.renderFrame(source, time);
  }

  // Draw buffer is volatile across event loops without preserveDrawingBuffer
  copyTo(ctx: CanvasRenderingContext2D, width = this.canvas.width, height = this.canvas.height) {
    ctx.drawImage(this.canvas, 0, 0, width, height);
  }

  dispose() {
    this.mount.dispose();
  }
}

export function backgroundFor(style: StyleSettings): string {
  return style.colorBack;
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
