"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import {
  type CaptureSource,
  clearCaptureSource,
  setCaptureSource,
} from "@/engine/capture-registry";
import { toCpuOptions } from "@/engine/cpu-dither";
import { type CpuRenderRequest, renderCpu } from "@/engine/cpu-dither-client";
import { getPixelRatio } from "@/lib/dpr";
import { useStudioStore } from "@/state/studio-store";

/** Live preview cap; exports render at their own size. */
const MAX_PREVIEW_DIM = 2400;

let videoNoticeShown = false;

/**
 * Diffusion (CPU) canvas. The worker keeps the full-resolution source and renders the framed,
 * dithered result at the canvas size, so Pixel Size, saturation and framing behave exactly like
 * they do on the GPU path. Superseded requests are dropped by the client.
 */
export function CpuCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  const options = useStudioStore(useShallow((s) => toCpuOptions(s.style)));
  const pxSize = useStudioStore((s) => s.style.pxSize);
  const frame = useStudioStore(useShallow((s) => s.frame));
  const decoded = useStudioStore((s) => s.decodedImage);
  const mediaType = useStudioStore((s) => s.source.mediaType);
  const isWebcamActive = useStudioStore((s) => s.isWebcamActive);
  const isStill = mediaType === "image" && !isWebcamActive;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const capture: CaptureSource = {
      canvas,
      drawTo: (ctx, w, h) => ctx.drawImage(canvas, 0, 0, w, h),
      getSource: () => null,
      getTime: () => 0,
    };
    setCaptureSource(capture);
    return () => clearCaptureSource(capture);
  }, []);

  useEffect(() => {
    if (!isStill && !videoNoticeShown) {
      videoNoticeShown = true;
      toast.info("Diffusion dithers still images only", {
        description: "Switch to the Ordered (GPU) method for video, webcam and patterns.",
      });
    }
  }, [isStill]);

  // Track the container in device pixels, coalescing resize bursts into one update per frame.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const dpr = getPixelRatio();
      const k = Math.min(
        1,
        MAX_PREVIEW_DIM / Math.max(container.clientWidth * dpr, container.clientHeight * dpr, 1),
      );
      const width = Math.floor(container.clientWidth * dpr * k);
      const height = Math.floor(container.clientHeight * dpr * k);
      if (width <= 0 || height <= 0) return;
      setSize((prev) =>
        prev?.width === width && prev.height === height ? prev : { width, height },
      );
    };
    measure();
    const observer = new ResizeObserver(() => {
      if (!raf) raf = requestAnimationFrame(measure);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const request = useMemo<CpuRenderRequest | null>(
    () => (size ? { ...size, pxSize, frame, options } : null),
    [size, pxSize, frame, options],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isStill || !decoded || !request) return;
    let stale = false;

    renderCpu(request)
      .then((bitmap) => {
        if (!bitmap) return;
        const ctx = canvas.getContext("2d");
        if (stale || !ctx) {
          bitmap.close();
          return;
        }
        if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
      })
      .catch((err) => console.warn("CPU dither failed:", err));

    return () => {
      stale = true;
    };
  }, [request, decoded, isStill]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        aria-label="DotShade Diffusion Canvas"
        className="pixel-art pointer-events-none absolute inset-0 h-full w-full"
      />
    </div>
  );
}
