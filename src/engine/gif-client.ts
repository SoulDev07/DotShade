import * as Comlink from "comlink";
import type { GifWorkerApi } from "./workers/gif.worker";

export interface GifWorkerEncoder {
  addFrame(frame: ImageData, delayMs: number): void;
  finish(): Promise<Blob>;
  dispose(): void;
}

export async function createGifEncoder(
  width: number,
  height: number,
  palette: string[] | null,
): Promise<GifWorkerEncoder> {
  const raw = new Worker(new URL("./workers/gif.worker.ts", import.meta.url), { type: "module" });
  const remote = Comlink.wrap<GifWorkerApi>(raw);
  await remote.start(width, height, palette);

  let failure: unknown = null;
  return {
    addFrame(frame, delayMs) {
      const buffer = frame.data.buffer as ArrayBuffer;
      remote
        .addFrame(Comlink.transfer(buffer, [buffer]), frame.width, frame.height, delayMs)
        .catch((err) => {
          failure ??= err;
        });
    },
    async finish() {
      const blob = await remote.finish();
      if (failure) throw failure;
      return blob;
    },
    dispose() {
      remote[Comlink.releaseProxy]();
      raw.terminate();
    },
  };
}
