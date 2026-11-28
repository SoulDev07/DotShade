import type { MetadataRoute } from "next";
import { DEFAULT_THEME, THEMES } from "@/theme/tokens";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DotShade",
    short_name: "DotShade",
    description: "Browser-based hardware dithering tool for images, video, and webcams.",
    start_url: "/",
    display: "standalone",
    background_color: THEMES[DEFAULT_THEME].surface,
    theme_color: THEMES[DEFAULT_THEME].surface,
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
