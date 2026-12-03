import type { ColorMode, DitherPattern, FitMode, ProceduralShape, RenderSettings } from "./types";

export type MountSource =
  | HTMLImageElement
  | HTMLVideoElement
  | HTMLCanvasElement
  | OffscreenCanvas
  | ImageBitmap;
export type SnapshotType = "image/png" | "image/webp" | "image/jpeg";

/** The WebGL2 ordered-dither renderer. */
export interface DitherMount {
  readonly canvas: HTMLCanvasElement;
  setImage(source: MountSource | null): void;
  /** The source currently bound to the renderer. */
  getSource(): MountSource | null;
  /** Current animation time, so a still can be taken of exactly what is on screen. */
  getTime(): number;
  updateOptions(options: RenderSettings): void;
  /**
   * Uploads `source`, draws one frame at an explicit animation time and returns. For offscreen
   * (headless) export renderers, which have no render loop of their own.
   */
  renderFrame(source: MountSource | null, time: number): void;
  /** Schedule one redraw on the next animation frame (coalesced). */
  invalidate(): void;
  /** Draw synchronously now. Used right before reading pixels back. */
  render(): void;
  /** Render, then copy the result into a 2D context in the same task. */
  captureTo(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  snapshotBlob(type?: SnapshotType, quality?: number): Promise<Blob | null>;
  dispose(): void;
}

/**
 * Cells across the long side of the output at Pixel Size 1.
 *
 * The dither grid is defined relative to the output, not to screen pixels: a given Pixel Size
 * always yields the same number of cells across the long side, whatever the canvas resolution.
 * A 1200px preview, a 4800px export and the CPU engine therefore show the same grid.
 */
export const GRID_REFERENCE_CELLS = 800;

/** Cell edge length in output pixels. Never below 1px, so tiny canvases degrade gracefully. */
export function getCellSize(width: number, height: number, pxSize: number): number {
  const longSide = Math.max(1, width, height);
  const cells = Math.round(GRID_REFERENCE_CELLS / Math.max(pxSize, 0.1));
  return longSide / Math.min(longSide, Math.max(1, cells));
}

export const DITHER_TYPE_IDS = {
  noise: 1,
  "2x2": 2,
  "4x4": 3,
  "8x8": 4,
  "16x16": 5,
  halftone: 6,
  crosshatch: 7,
  clustered: 8,
} as const satisfies Record<DitherPattern, number>;

export const COLOR_MODE_IDS = {
  paper: 1,
  duotone: 2,
  original: 3,
  palette: 4,
  grayscale: 5,
} as const satisfies Record<ColorMode, number>;

export const FIT_MODE_IDS = {
  contain: 1,
  cover: 2,
  fill: 3,
} as const satisfies Record<FitMode, number>;

export const PROCEDURAL_SHAPE_IDS = {
  simplex: 1,
  warp: 2,
  dots: 3,
  waves: 4,
  ripple: 5,
  swirl: 6,
  sphere: 7,
} as const satisfies Record<ProceduralShape, number>;

export function getSourceSize(source: MountSource): { width: number; height: number } {
  if (source instanceof HTMLVideoElement) {
    return { width: source.videoWidth || 1, height: source.videoHeight || 1 };
  }
  if (source instanceof HTMLImageElement) {
    return {
      width: source.naturalWidth || source.width || 1,
      height: source.naturalHeight || source.height || 1,
    };
  }
  return { width: source.width || 1, height: source.height || 1 };
}
