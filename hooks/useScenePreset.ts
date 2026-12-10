"use client";

import { useState, useSyncExternalStore } from "react";
import type { ScenePreset } from "@/types/work";

export interface UseScenePresetResult {
  preset: ScenePreset;
  activeIndex: number;
  setActiveIndex: (idx: number) => void;
}

const DESKTOP_PRESET: ScenePreset = {
  breakpoint: "desktop",
  sceneWidth: "100%",
  studentScale: 1,
  isSwipeable: false,
};

const TABLET_PRESET: ScenePreset = {
  breakpoint: "tablet",
  sceneWidth: "135vw",
  studentScale: 0.92,
  isSwipeable: true,
};

const MOBILE_PRESET: ScenePreset = {
  breakpoint: "mobile",
  sceneWidth: "170vw",
  studentScale: 0.96,
  isSwipeable: true,
};

function getServerSnapshot(): ScenePreset {
  return DESKTOP_PRESET;
}

function getClientSnapshot(): ScenePreset {
  if (typeof window === "undefined") {
    return DESKTOP_PRESET;
  }

  if (typeof window.matchMedia === "function") {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      return DESKTOP_PRESET;
    }
    if (window.matchMedia("(min-width: 768px)").matches) {
      return TABLET_PRESET;
    }
    return MOBILE_PRESET;
  }

  const width = window.innerWidth;
  if (width >= 1024) return DESKTOP_PRESET;
  if (width >= 768) return TABLET_PRESET;
  return MOBILE_PRESET;
}

function subscribeToViewport(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const cleanups: Array<() => void> = [];

  if (typeof window.matchMedia === "function") {
    const desktopMq = window.matchMedia("(min-width: 1024px)");
    const tabletMq = window.matchMedia("(min-width: 768px)");

    const addMqListener = (mq: MediaQueryList) => {
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", callback);
        cleanups.push(() => mq.removeEventListener("change", callback));
      } else {
        mq.addListener(callback);
        cleanups.push(() => mq.removeListener(callback));
      }
    };

    addMqListener(desktopMq);
    addMqListener(tabletMq);
  }

  window.addEventListener("resize", callback, { passive: true });
  cleanups.push(() => window.removeEventListener("resize", callback));

  return () => {
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
}

export function useScenePreset(): UseScenePresetResult {
  const [activeIndex, setActiveIndex] = useState(0);
  const preset = useSyncExternalStore(
    subscribeToViewport,
    getClientSnapshot,
    getServerSnapshot,
  );

  return {
    preset,
    activeIndex,
    setActiveIndex,
  };
}

export default useScenePreset;
