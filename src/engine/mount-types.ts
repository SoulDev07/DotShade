import type { ColorMode, DitherPattern, FitMode, ProceduralShape, RenderSettings } from "./types";

export type MountSource =
  | HTMLImageElement
  | HTMLVideoElement
  | HTMLCanvasElement
  | OffscreenCanvas
  | ImageBitmap;
export type SnapshotType = "image/png" | "image/webp" | "image/jpeg";

export interface DitherMount {
  readonly canvas: HTMLCanvasElement;
  setImage(source: MountSource | null): void;
  getSource(): MountSource | null;
  getTime(): number;
  updateOptions(options: RenderSettings): void;
  renderFrame(source: MountSource | null, time: number): void;
  invalidate(): void;
  render(): void;
  captureTo(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  snapshotBlob(type?: SnapshotType, quality?: number): Promise<Blob | null>;
  dispose(): void;
}

export const GRID_REFERENCE_CELLS = 800;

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
    return { width: source.naturalWidth || 1, height: source.naturalHeight || 1 };
  }
  return { width: source.width || 1, height: source.height || 1 };
}
