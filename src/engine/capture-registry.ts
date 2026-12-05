import type { MountSource } from "./mount-types";

export interface CaptureSource {
  readonly canvas: HTMLCanvasElement;
  drawTo(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  getSource(): MountSource | null;
  getTime(): number;
}

let active: CaptureSource | null = null;

export function setCaptureSource(source: CaptureSource | null) {
  active = source;
}

export function clearCaptureSource(source: CaptureSource) {
  if (active === source) active = null;
}

export function getCaptureSource(): CaptureSource | null {
  return active;
}
