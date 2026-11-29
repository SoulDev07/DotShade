import { DEFAULT_STYLE } from "@/engine/defaults";
import { PALETTE_MAP } from "@/engine/palettes";
import { clampToRange, type RangedSetting } from "@/engine/setting-ranges";
import {
  COLOR_MODES,
  CPU_ALGORITHMS,
  DITHER_PATTERNS,
  ENGINE_MODES,
  PROCEDURAL_SHAPES,
  type StyleSettings,
} from "@/engine/types";

const MAX_PALETTE_COLORS = 16;
const HEX6 = /^[0-9a-f]{6}$/i;

type EnumKey = "engine" | "ditherType" | "cpuAlgorithm" | "colorMode" | "proceduralShape";
type NumberKey = Extract<RangedSetting, keyof StyleSettings>;
type ColorKey = "colorBack" | "colorFront" | "colorHighlight";

const ENUM_KEYS: Record<string, { field: EnumKey; values: readonly string[] }> = {
  e: { field: "engine", values: ENGINE_MODES },
  d: { field: "ditherType", values: DITHER_PATTERNS },
  ca: { field: "cpuAlgorithm", values: CPU_ALGORITHMS },
  cm: { field: "colorMode", values: COLOR_MODES },
  ps: { field: "proceduralShape", values: PROCEDURAL_SHAPES },
};

const NUMBER_KEYS: Record<string, NumberKey> = {
  px: "pxSize",
  th: "threshold",
  ha: "halftoneAngle",
  hs: "halftoneScale",
  cs: "colorSteps",
  br: "brightness",
  co: "contrast",
  sa: "saturation",
  ga: "gamma",
  as: "animationSpeed",
};

const COLOR_KEYS: Record<string, ColorKey> = {
  cb: "colorBack",
  cf: "colorFront",
  ch: "colorHighlight",
};

const stripHash = (hex: string) => hex.replace(/^#/, "").toLowerCase();
const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((c, i) => stripHash(c) === stripHash(b[i]));

export function encodeStyle(style: StyleSettings): string {
  const params = new URLSearchParams();

  for (const [key, { field }] of Object.entries(ENUM_KEYS)) {
    if (style[field] !== DEFAULT_STYLE[field]) params.set(key, style[field]);
  }
  for (const [key, field] of Object.entries(NUMBER_KEYS)) {
    if (style[field] !== DEFAULT_STYLE[field])
      params.set(key, String(Number(style[field].toFixed(3))));
  }
  for (const [key, field] of Object.entries(COLOR_KEYS)) {
    if (stripHash(style[field]) !== stripHash(DEFAULT_STYLE[field]))
      params.set(key, stripHash(style[field]));
  }
  if (style.inverted !== DEFAULT_STYLE.inverted) params.set("inv", style.inverted ? "1" : "0");

  const defaultPalette =
    style.paletteId === DEFAULT_STYLE.paletteId && sameList(style.palette, DEFAULT_STYLE.palette);
  if (!defaultPalette) {
    const builtIn = PALETTE_MAP.get(style.paletteId);
    if (builtIn && sameList(builtIn.colors, style.palette)) {
      params.set("p", builtIn.id);
    } else {
      params.set("pc", style.palette.slice(0, MAX_PALETTE_COLORS).map(stripHash).join("-"));
    }
  }

  return params.toString();
}

export function decodeStyle(input: string): Partial<StyleSettings> {
  const out: Partial<StyleSettings> = {};
  try {
    let code = String(input ?? "").trim();
    const hashAt = code.indexOf("#");
    if (hashAt >= 0) code = code.slice(hashAt + 1);
    const params = new URLSearchParams(code);

    for (const [key, { field, values }] of Object.entries(ENUM_KEYS)) {
      const v = params.get(key);
      if (v !== null && values.includes(v)) (out as Record<string, unknown>)[field] = v;
    }
    for (const [key, field] of Object.entries(NUMBER_KEYS)) {
      const raw = params.get(key);
      if (raw === null || raw.trim() === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n)) continue;
      const clamped = clampToRange(field, n);
      (out as Record<string, unknown>)[field] =
        field === "colorSteps" ? Math.round(clamped) : clamped;
    }
    for (const [key, field] of Object.entries(COLOR_KEYS)) {
      const v = params.get(key);
      if (v !== null && HEX6.test(v)) out[field] = `#${v.toLowerCase()}`;
    }
    const inv = params.get("inv");
    if (inv === "1" || inv === "0") out.inverted = inv === "1";

    const builtIn = params.get("p");
    const custom = params.get("pc");
    if (builtIn && PALETTE_MAP.has(builtIn)) {
      const pal = PALETTE_MAP.get(builtIn);
      if (pal) {
        out.paletteId = pal.id;
        out.palette = [...pal.colors];
      }
    } else if (custom) {
      const colors = custom
        .split("-")
        .filter((c) => HEX6.test(c))
        .slice(0, MAX_PALETTE_COLORS)
        .map((c) => `#${c.toLowerCase()}`);
      if (colors.length > 0) {
        out.paletteId = "custom";
        out.palette = colors;
      }
    }
  } catch {
    return {};
  }
  return out;
}
