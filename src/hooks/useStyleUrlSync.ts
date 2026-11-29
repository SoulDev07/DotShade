import { useEffect, useLayoutEffect } from "react";
import { useStudioStore } from "@/state/studio-store";
import { encodeStyle } from "@/state/style-codec";
import { applyStyleCode } from "@/state/style-url";

const DEBOUNCE_MS = 300;

export function useStyleUrlSync() {
  useLayoutEffect(() => {
    if (location.hash.length > 1) applyStyleCode(location.hash);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const write = () => {
      const code = encodeStyle(useStudioStore.getState().style);
      const next = `${location.pathname}${location.search}${code ? `#${code}` : ""}`;
      if (next !== `${location.pathname}${location.search}${location.hash}`) {
        history.replaceState(null, "", next);
      }
    };

    const unsubscribe = useStudioStore.subscribe(
      (s) => s.style,
      () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(write, DEBOUNCE_MS);
      },
    );

    const onHashChange = () => {
      if (location.hash.length > 1) applyStyleCode(location.hash);
    };
    window.addEventListener("hashchange", onHashChange);

    return () => {
      unsubscribe();
      window.removeEventListener("hashchange", onHashChange);
      if (timer) clearTimeout(timer);
    };
  }, []);
}
