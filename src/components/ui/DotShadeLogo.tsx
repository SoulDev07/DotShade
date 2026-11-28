import { useId } from "react";
import { cn } from "@/lib/utils";

interface DotShadeLogoProps {
  className?: string;
  size?: number;
}

/**
 * Pixel-art brand logo using 2x2 SVG patterns to recreate hardware halftone dithering.
 */
export function DotShadeLogo({ className, size = 24 }: DotShadeLogoProps) {
  const uid = useId();
  const p50 = `${uid}-d50`;
  const p25 = `${uid}-d25`;
  const p75 = `${uid}-d75`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={cn("text-fg shrink-0 select-none", className)}
      shapeRendering="crispEdges"
      aria-label="DotShade Logo"
    >
      <defs>
        <pattern id={p50} width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="1" height="1" fill="currentColor" />
          <rect x="1" y="1" width="1" height="1" fill="currentColor" />
        </pattern>
        <pattern id={p25} width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="1" height="1" fill="currentColor" />
        </pattern>
        <pattern id={p75} width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill="currentColor" />
          <rect x="1" y="1" width="1" height="1" fill="var(--surface)" />
        </pattern>
      </defs>

      <rect width="32" height="32" fill="var(--surface)" />
      <rect x="4" y="4" width="24" height="24" fill="currentColor" />
      <rect x="5" y="5" width="22" height="22" fill="var(--surface-raised)" />

      <rect x="6" y="6" width="5" height="20" fill="currentColor" />
      <rect x="11" y="6" width="5" height="20" fill={`url(#${p75})`} />
      <rect x="16" y="6" width="5" height="20" fill={`url(#${p50})`} />
      <rect x="21" y="6" width="5" height="20" fill={`url(#${p25})`} />

      <rect x="10" y="10" width="12" height="12" fill="currentColor" />
      <rect x="11" y="11" width="10" height="10" fill="var(--surface)" />
      <rect x="14" y="14" width="4" height="4" fill="currentColor" />
    </svg>
  );
}
