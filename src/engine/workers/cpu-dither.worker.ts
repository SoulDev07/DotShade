import * as Comlink from "comlink";
import { type CpuDitherOptions, processCpuDitheringData } from "../cpu-dither";
import { extractPaletteFromImageData } from "../gif-export";
import { getCellSize } from "../mount-types";
import type { FrameSettings } from "../types";

/** Everything needed to produce one CPU frame at an arbitrary output size. */
export interface CpuRenderRequest {
  /** Output size in pixels. The dither grid is derived from it, exactly like the GPU path. */
  width: number;
  height: number;
  pxSize: number;
  frame: FrameSettings;
  options: CpuDitherOptions;
}

/** Palette extraction works on a small copy; quantizing millions of pixels adds nothing. */
const PALETTE_SAMPLE_DIM = 256;

let sourceId = -1;
let sourceBitmap: ImageBitmap | null = null;
let palettePixels: ImageData | null = null;

function fitSize(w: number, h: number, maxDim: number): { w: number; h: number } {
  const k = Math.min(1, maxDim / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/**
 * Draws the bitmap into `ctx` (in output-pixel units) with the same fit / scale / rotation /
 * offset maths as the GPU shader's `computeImageUV`.
 */
function drawFramed(
  ctx: OffscreenCanvasRenderingContext2D,
  bitmap: ImageBitmap,
  width: number,
  height: number,
  frame: FrameSettings,
) {
  const aspect = bitmap.width / Math.max(1, bitmap.height);
  let boxW: number;
  let boxH: number;
  if (frame.fit === "fill") {
    boxW = width;
    boxH = height;
  } else {
    const side =
      frame.fit === "contain" ? Math.min(width / aspect, height) : Math.max(width / aspect, height);
    boxW = side * aspect;
    boxH = boxW / aspect;
  }
  const scale = Math.max(frame.scale, 0.01);
  ctx.translate(width / 2 + frame.offsetX * boxW, height / 2 - frame.offsetY * boxH);
  ctx.rotate((frame.rotation * Math.PI) / 180);
  ctx.drawImage(bitmap, (-boxW * scale) / 2, (-boxH * scale) / 2, boxW * scale, boxH * scale);
}

/** frame -> downscale to the dither grid -> error diffusion -> nearest-neighbour upscale. */
function renderCanvas(bitmap: ImageBitmap, req: CpuRenderRequest): OffscreenCanvas {
  const width = Math.max(1, Math.round(req.width));
  const height = Math.max(1, Math.round(req.height));
  const cell = getCellSize(width, height, req.pxSize);
  const gridW = Math.max(1, Math.ceil(width / cell - 1e-6));
  const gridH = Math.max(1, Math.ceil(height / cell - 1e-6));

  const grid = new OffscreenCanvas(gridW, gridH);
  const gctx = grid.getContext("2d", { willReadFrequently: true });
  if (!gctx) throw new Error("Could not create the CPU engine's 2D context");
  gctx.imageSmoothingEnabled = true;
  gctx.imageSmoothingQuality = "high";
  gctx.scale(1 / cell, 1 / cell);
  drawFramed(gctx, bitmap, width, height, req.frame);
  gctx.setTransform(1, 0, 0, 1, 0, 0);

  const source = gctx.getImageData(0, 0, gridW, gridH);
  const dithered = processCpuDitheringData(source.data, gridW, gridH, req.options);
  gctx.putImageData(dithered, 0, 0);

  const out = new OffscreenCanvas(width, height);
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Could not create the CPU engine's output context");
  octx.imageSmoothingEnabled = false;
  octx.drawImage(grid, 0, 0, gridW * cell, gridH * cell);
  return out;
}

export const cpuDitherWorker = {
  /** Keeps the full-resolution bitmap so any output size can be rendered from it. */
  setSource(id: number, bitmap: ImageBitmap): { width: number; height: number } {
    sourceBitmap?.close();
    sourceBitmap = bitmap;
    sourceId = id;

    const { w, h } = fitSize(bitmap.width, bitmap.height, PALETTE_SAMPLE_DIM);
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Could not create OffscreenCanvas 2D context");
    ctx.drawImage(bitmap, 0, 0, w, h);
    palettePixels = ctx.getImageData(0, 0, w, h);
    return { width: bitmap.width, height: bitmap.height };
  },

  /** Returns `null` when the requested source is no longer the loaded one. */
  render(id: number, req: CpuRenderRequest): ImageBitmap | null {
    if (id !== sourceId || !sourceBitmap) return null;
    const bitmap = renderCanvas(sourceBitmap, req).transferToImageBitmap();
    return Comlink.transfer(bitmap, [bitmap]);
  },

  async renderBlob(
    id: number,
    req: CpuRenderRequest,
    type: "image/png" | "image/webp" | "image/jpeg",
    quality: number,
  ): Promise<Blob | null> {
    if (id !== sourceId || !sourceBitmap) return null;
    return renderCanvas(sourceBitmap, req).convertToBlob({ type, quality });
  },

  extractPalette(id: number, count: number): string[] | null {
    if (id !== sourceId || !palettePixels) return null;
    return extractPaletteFromImageData(palettePixels, count);
  },
};

export type CpuDitherWorkerApi = typeof cpuDitherWorker;

Comlink.expose(cpuDitherWorker);
