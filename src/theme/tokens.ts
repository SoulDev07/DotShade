/**
 * TS mirror of each theme's key colours, for places CSS variables can't reach
 * (viewport theme-color, the PWA manifest, static SVG art). Keep in sync with globals.css.
 */
export const THEME_IDS = ["night", "paper", "phosphor", "amber"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeTokens {
  label: string;
  surface: string;
  fg: string;
  line: string;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  night: { label: "Night", surface: "#000000", fg: "#ffffff", line: "#3a3a40" },
  paper: { label: "Paper", surface: "#f4f1ea", fg: "#111111", line: "#c2beb4" },
  phosphor: { label: "Phosphor", surface: "#020a03", fg: "#4aff68", line: "#115c1f" },
  amber: { label: "Amber", surface: "#0a0400", fg: "#ffc870", line: "#5c3200" },
};

export const DEFAULT_THEME: ThemeId = "night";
