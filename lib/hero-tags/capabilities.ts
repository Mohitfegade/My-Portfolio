export interface HeroTagsCapabilities {
  allowed: boolean;
  reducedMotion: boolean;
  coarsePointer: boolean;
  saveData: boolean;
  canvas2d: boolean;
}

interface NetworkInfoLike {
  saveData?: boolean;
}

export function detectHeroTagsCapabilities(): HeroTagsCapabilities {
  if (typeof window === "undefined") {
    return {
      allowed: false,
      reducedMotion: false,
      coarsePointer: false,
      saveData: false,
      canvas2d: false,
    };
  }

  const reducedMotion = Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  );
  const coarsePointer = Boolean(
    window.matchMedia?.("(pointer: coarse)")?.matches,
  );
  const saveData = Boolean(
    (navigator as Navigator & { connection?: NetworkInfoLike }).connection
      ?.saveData,
  );

  let canvas2d = false;
  try {
    const c = document.createElement("canvas");
    canvas2d = Boolean(c.getContext("2d"));
  } catch {
    canvas2d = false;
  }

  return {
    allowed: canvas2d && !reducedMotion,
    reducedMotion,
    coarsePointer,
    saveData,
    canvas2d,
  };
}
