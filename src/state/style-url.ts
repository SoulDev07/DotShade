import { DEFAULT_STYLE } from "@/engine/defaults";
import { useStudioStore } from "./studio-store";
import { decodeStyle, encodeStyle } from "./style-codec";

export function applyStyleCode(input: string): boolean {
  const decoded = decodeStyle(input);
  if (Object.keys(decoded).length === 0) return false;
  useStudioStore.getState().applyStyle({ ...DEFAULT_STYLE, ...decoded });
  return true;
}

export function getShareUrl(): string {
  const code = encodeStyle(useStudioStore.getState().style);
  return `${location.origin}/${code ? `#${code}` : ""}`;
}
