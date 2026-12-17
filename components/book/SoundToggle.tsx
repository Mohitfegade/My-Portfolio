"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  isPageSoundEnabled,
  preloadPageSoundOnGesture,
  setPageSoundEnabled,
  subscribePageSound,
} from "@/lib/book/pageSound";
import { CONTROLS_C } from "@/lib/story/stageUnits";

function getServerSnapshot(): boolean {
  return true;
}

/**
 * Compact speaker toggle icon beside the stage right chevron (`aria-pressed`, `localStorage` persisted).
 */
export function SoundToggle() {
  const soundOn = useSyncExternalStore(
    subscribePageSound,
    isPageSoundEnabled,
    getServerSnapshot,
  );

  return (
    <button
      type="button"
      onClick={() => {
        preloadPageSoundOnGesture();
        setPageSoundEnabled(!soundOn);
      }}
      aria-pressed={soundOn}
      aria-label="Page turn sound on/off"
      title={soundOn ? "Page turn sound: ON" : "Page turn sound: OFF"}
      style={{
        right: `${CONTROLS_C.chevronEdgeInsetPct}%`,
        top: "calc(50% + 56px)",
        width: "36px",
        height: "36px",
      }}
      className="pointer-events-auto absolute z-[32] flex cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#14110F]/82 text-[#FFFDF8] shadow-md backdrop-blur-sm transition-transform duration-150 hover:scale-105 hover:border-[#FF6A13] hover:text-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
    >
      {soundOn ? (
        <Volume2 className="h-4 w-4" aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4 opacity-70" aria-hidden="true" />
      )}
    </button>
  );
}

export default SoundToggle;
