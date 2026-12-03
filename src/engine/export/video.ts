import { DEFAULT_COLORS } from "../defaults";
import type { RenderSettings } from "../types";
import { OffscreenRenderer, throwIfAborted } from "./output";

export type VideoFormat = "mp4" | "webm";

export interface VideoExportOptions {
  settings: RenderSettings;
  format: VideoFormat;
  /** Output size in pixels (even numbers). */
  width: number;
  height: number;
  signal: AbortSignal;
  /** 0..1 */
  onProgress: (progress: number) => void;
}

const loadMediabunny = () => import("mediabunny");

function mimeFor(format: VideoFormat) {
  return format === "mp4" ? "video/mp4" : "video/webm";
}

/** Picks a codec the browser can actually encode for the container. */
async function pickCodec(format: VideoFormat) {
  const { canEncodeVideo } = await loadMediabunny();
  const candidates =
    format === "mp4" ? (["avc", "hevc"] as const) : (["vp9", "vp8", "av1"] as const);
  for (const codec of candidates) {
    if (await canEncodeVideo(codec).catch(() => false)) return codec;
  }
  throw new Error(
    format === "mp4"
      ? "This browser can't encode H.264 video. Try WebM."
      : "This browser can't encode WebM video. Try MP4.",
  );
}

/** Canvas the encoder reads from. Cleared to the background colour so empty areas aren't black. */
function createFrameCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create a 2D context");
  return { canvas, ctx };
}

export interface VideoFileExportOptions extends VideoExportOptions {
  file: Blob;
  /** Seconds into the source; omit both for the whole clip. */
  trim?: { start: number; end?: number };
}

/**
 * Re-renders every frame of an uploaded video through the dither shader, frame-accurately,
 * and keeps the original audio. Runs as fast as the encoder allows, independent of playback
 * and of whether the tab is visible.
 */
export async function exportVideoFile(opts: VideoFileExportOptions): Promise<Blob> {
  const { settings, format, width, height, signal, onProgress, file, trim } = opts;
  const mb = await loadMediabunny();
  const codec = await pickCodec(format);

  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  const target = new mb.BufferTarget();
  const output = new mb.Output({
    format: format === "mp4" ? new mb.Mp4OutputFormat() : new mb.WebMOutputFormat(),
    target,
  });

  const renderer = new OffscreenRenderer(settings, width, height);
  const { canvas: frameCanvas, ctx: frameCtx } = createFrameCanvas(width, height);
  const scratch = document.createElement("canvas");
  const scratchCtx = scratch.getContext("2d");
  if (!scratchCtx) throw new Error("Could not create a 2D context");

  try {
    const conversion = await mb.Conversion.init({
      input,
      output,
      trim,
      showWarnings: false,
      video: {
        codec,
        quality: mb.QUALITY_HIGH,
        forceTranscode: true,
        processedWidth: width,
        processedHeight: height,
        process: (sample) => {
          // `draw` applies the file's rotation/flip metadata, so portrait phone clips are upright.
          const w = sample.displayWidth;
          const h = sample.displayHeight;
          if (scratch.width !== w || scratch.height !== h) {
            scratch.width = w;
            scratch.height = h;
          }
          sample.draw(scratchCtx, 0, 0);
          renderer.renderFrame(scratch, 0);
          frameCtx.fillStyle = settings.colorBack || DEFAULT_COLORS.back;
          frameCtx.fillRect(0, 0, width, height);
          renderer.copyTo(frameCtx);
          return frameCanvas;
        },
      },
      audio: { discard: false },
    });

    if (!conversion.isValid) throw new Error("This video can't be converted in this browser.");
    conversion.onProgress = (p) => onProgress(Math.min(1, p));

    const cancel = () => void conversion.cancel();
    signal.addEventListener("abort", cancel, { once: true });
    try {
      throwIfAborted(signal);
      await conversion.execute();
    } finally {
      signal.removeEventListener("abort", cancel);
    }
    throwIfAborted(signal);

    if (!target.buffer) throw new Error("The encoder produced no data.");
    return new Blob([target.buffer], { type: mimeFor(format) });
  } finally {
    renderer.dispose();
    input.dispose();
  }
}

export interface ProceduralVideoExportOptions extends VideoExportOptions {
  seconds: number;
  fps?: number;
}

/**
 * Procedural patterns have no source video, so frames are rendered at fixed time steps
 * (`i / fps`). Playback speed is exact and the encode isn't tied to wall-clock time.
 */
export async function exportProceduralVideo(opts: ProceduralVideoExportOptions): Promise<Blob> {
  const { settings, format, width, height, signal, onProgress, seconds, fps = 30 } = opts;
  const mb = await loadMediabunny();
  const codec = await pickCodec(format);

  const target = new mb.BufferTarget();
  const output = new mb.Output({
    format: format === "mp4" ? new mb.Mp4OutputFormat() : new mb.WebMOutputFormat(),
    target,
  });
  const renderer = new OffscreenRenderer(settings, width, height);
  const { canvas: frameCanvas, ctx: frameCtx } = createFrameCanvas(width, height);
  const videoSource = new mb.CanvasSource(frameCanvas, { codec, quality: mb.QUALITY_HIGH });

  try {
    output.addVideoTrack(videoSource, { frameRate: fps });
    await output.start();

    const total = Math.max(1, Math.round(seconds * fps));
    const step = 1 / fps;
    for (let i = 0; i < total; i++) {
      throwIfAborted(signal);
      renderer.renderFrame(null, i * step * settings.animationSpeed);
      frameCtx.clearRect(0, 0, width, height);
      renderer.copyTo(frameCtx);
      await videoSource.add(i * step, step);
      onProgress((i + 1) / total);
    }

    videoSource.close();
    await output.finalize();
    if (!target.buffer) throw new Error("The encoder produced no data.");
    return new Blob([target.buffer], { type: mimeFor(format) });
  } catch (err) {
    try {
      if (output.state !== "finalized") await output.cancel();
    } catch {
      // Already torn down.
    }
    throw err;
  } finally {
    renderer.dispose();
  }
}

/**
 * Real-time capture of the live canvas. Only used for webcam, which can't be re-rendered
 * frame by frame because its frames only exist while the camera runs.
 */
export async function recordLiveCanvas(opts: {
  canvas: HTMLCanvasElement;
  seconds: number;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}): Promise<Blob> {
  const { canvas, seconds, signal, onProgress } = opts;
  if (typeof MediaRecorder === "undefined") throw new Error("Recording isn't supported here.");

  const stream = canvas.captureStream(30);
  const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((type) =>
    MediaRecorder.isTypeSupported(type),
  );
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<Blob>((resolve, reject) => {
    const startedAt = performance.now();
    const totalMs = seconds * 1000;
    let finished = false;

    const finish = (action: () => void) => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      signal.removeEventListener("abort", onAbort);
      for (const track of stream.getTracks()) track.stop();
      action();
    };
    const onAbort = () => {
      if (recorder.state !== "inactive") recorder.stop();
      finish(() => reject(new DOMException("Cancelled", "AbortError")));
    };
    const timer = setInterval(() => {
      const elapsed = performance.now() - startedAt;
      onProgress(Math.min(1, elapsed / totalMs));
      if (elapsed >= totalMs && recorder.state !== "inactive") recorder.stop();
    }, 100);

    recorder.onstop = () => finish(() => resolve(new Blob(chunks, { type: "video/webm" })));
    recorder.onerror = () => finish(() => reject(new Error("Recording failed.")));
    signal.addEventListener("abort", onAbort, { once: true });
    recorder.start();
  });
}
