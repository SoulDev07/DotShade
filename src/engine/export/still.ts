import { getCaptureSource } from "../capture-registry";
import { toCpuOptions } from "../cpu-dither";
import { renderCpuBlob } from "../cpu-dither-client";
import type { SnapshotType } from "../mount-types";
import { backgroundFor, type ExportContext, OffscreenRenderer } from "./output";

const canvasToBlob = (canvas: HTMLCanvasElement, type: SnapshotType, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Renders the current look at exactly `width` x `height` and encodes it. The dither grid is
 * defined relative to the output, so a larger size is the same picture with more detail.
 */
export async function renderStill(
  ctx: ExportContext,
  width: number,
  height: number,
  type: SnapshotType,
  quality = 0.95,
  /** Animation time to render at; pass the on-screen time to capture exactly what is shown. */
  time = 0,
): Promise<Blob> {
  const { settings } = ctx;

  if (settings.engine === "cpu") {
    const blob = await renderCpuBlob(
      {
        width,
        height,
        pxSize: settings.pxSize,
        frame: {
          fit: settings.fit,
          scale: settings.scale,
          rotation: settings.rotation,
          offsetX: settings.offsetX,
          offsetY: settings.offsetY,
        },
        options: toCpuOptions(settings),
      },
      type,
      quality,
    );
    if (!blob) throw new Error("The diffusion engine has no image loaded.");
    return blob;
  }

  const renderer = new OffscreenRenderer(settings, width, height);
  try {
    renderer.renderFrame(getCaptureSource()?.getSource() ?? null, time);

    let target = renderer.canvas;
    if (type === "image/jpeg") {
      // JPEG has no alpha: flatten any transparent border onto the background colour.
      const flat = document.createElement("canvas");
      flat.width = width;
      flat.height = height;
      const fctx = flat.getContext("2d");
      if (!fctx) throw new Error("Could not create a 2D context");
      fctx.fillStyle = backgroundFor(settings);
      fctx.fillRect(0, 0, width, height);
      renderer.copyTo(fctx);
      target = flat;
    }
    const blob = await canvasToBlob(target, type, quality);
    if (!blob) throw new Error("The browser could not encode an image this large.");
    return blob;
  } finally {
    renderer.dispose();
  }
}
