import * as Comlink from "comlink";
import type { SnapshotType } from "./mount-types";
import type { CpuDitherWorkerApi, CpuRenderRequest } from "./workers/cpu-dither.worker";

export type { CpuRenderRequest } from "./workers/cpu-dither.worker";

let worker: Comlink.Remote<CpuDitherWorkerApi> | null = null;

function getWorker(): Comlink.Remote<CpuDitherWorkerApi> {
  if (!worker) {
    worker = Comlink.wrap<CpuDitherWorkerApi>(
      new Worker(new URL("./workers/cpu-dither.worker.ts", import.meta.url), { type: "module" }),
    );
  }
  return worker;
}

let currentBitmap: ImageBitmap | null = null;
let currentId = 0;
let sentId = -1;
let sending: Promise<void> | null = null;

export function setCpuSource(bitmap: ImageBitmap | null) {
  currentBitmap = bitmap;
  currentId++;
}

export function hasCpuSource(): boolean {
  return currentBitmap !== null;
}

async function ensureSourceSent(): Promise<number | null> {
  if (!currentBitmap) return null;
  const id = currentId;
  if (sentId !== id) {
    sending ??= (async () => {
      try {
        const bitmap = currentBitmap;
        if (!bitmap || sentId === currentId) return;
        const clone = await createImageBitmap(bitmap);
        const sourceIdToSend = currentId;
        await getWorker().setSource(sourceIdToSend, Comlink.transfer(clone, [clone]));
        sentId = sourceIdToSend;
      } finally {
        sending = null;
      }
    })();
    await sending;
  }
  return sentId === currentId ? currentId : null;
}

interface PendingRender {
  request: CpuRenderRequest;
  resolve: (value: ImageBitmap | null) => void;
}

let inFlight = false;
let pending: PendingRender | null = null;

async function runRender(request: CpuRenderRequest): Promise<ImageBitmap | null> {
  inFlight = true;
  try {
    const id = await ensureSourceSent();
    if (id === null) return null;
    return await getWorker().render(id, request);
  } finally {
    inFlight = false;
    const next = pending;
    pending = null;
    if (next) runRender(next.request).then(next.resolve, () => next.resolve(null));
  }
}

export function renderCpu(request: CpuRenderRequest): Promise<ImageBitmap | null> {
  if (inFlight) {
    pending?.resolve(null);
    return new Promise((resolve) => {
      pending = { request, resolve };
    });
  }
  return runRender(request);
}

export async function renderCpuBlob(
  request: CpuRenderRequest,
  type: SnapshotType,
  quality: number,
): Promise<Blob | null> {
  const id = await ensureSourceSent();
  if (id === null) return null;
  return getWorker().renderBlob(id, request, type, quality);
}

export async function extractCpuPalette(count: number): Promise<string[] | null> {
  const id = await ensureSourceSent();
  if (id === null) return null;
  return getWorker().extractPalette(id, count);
}
