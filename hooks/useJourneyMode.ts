"use client";

import { useSyncExternalStore } from "react";

export type JourneyMode = "scroll" | "static";

const MOBILE_BREAKPOINT_PX = 768;

function getClientJourneyMode(): JourneyMode {
  if (typeof window === "undefined") return "static";
  const reducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const isSmallScreen = window.innerWidth < MOBILE_BREAKPOINT_PX;
  return reducedMotion || isSmallScreen ? "static" : "scroll";
}

function getServerJourneyMode(): JourneyMode {
  return "static";
}

function subscribeJourneyMode(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const widthQuery = window.matchMedia?.(
    `(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`,
  );

  motionQuery?.addEventListener?.("change", onStoreChange);
  widthQuery?.addEventListener?.("change", onStoreChange);
  window.addEventListener("resize", onStoreChange, { passive: true });

  return () => {
    motionQuery?.removeEventListener?.("change", onStoreChange);
    widthQuery?.removeEventListener?.("change", onStoreChange);
    window.removeEventListener("resize", onStoreChange);
  };
}

export function useJourneyMode(): JourneyMode {
  return useSyncExternalStore(
    subscribeJourneyMode,
    getClientJourneyMode,
    getServerJourneyMode,
  );
}

export default useJourneyMode;
