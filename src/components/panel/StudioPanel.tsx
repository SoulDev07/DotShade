"use client";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { DesktopPanel } from "./DesktopPanel";
import { MobileSheet } from "./MobileSheet";

export function StudioPanel() {
  const isDesktop = useMediaQuery("(min-width: 640px)");
  return isDesktop ? <DesktopPanel /> : <MobileSheet />;
}
