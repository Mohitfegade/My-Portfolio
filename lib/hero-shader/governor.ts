import type { Quality } from "./types";

const GOVERNOR_SAMPLE_FRAMES = 60;
const GOVERNOR_OUTLIER_MAX_MS = 200;
const GOVERNOR_STEP_DOWN_MEAN_MS = 20;

export interface ShaderGovernor {
  getQuality(): Quality;
  recordFrame(dtMs: number): Quality | null;
  hasEvaluated(): boolean;
  reset(): void;
}

function stepDownQuality(quality: Quality): Quality {
  if (quality === 2) return 1;
  if (quality === 1) return 0;
  return 0;
}

/**
 * Monitors the first 60 active frame deltas (ignoring background-tab outliers > 200ms).
 * Steps quality down once if mean frame time exceeds 20ms and never steps back up.
 */
export function createShaderGovernor(initialQuality: Quality): ShaderGovernor {
  let quality: Quality = initialQuality;
  let samples = 0;
  let totalMs = 0;
  let evaluated = false;

  return {
    getQuality(): Quality {
      return quality;
    },

    recordFrame(dtMs: number): Quality | null {
      if (evaluated) {
        return null;
      }

      if (
        typeof dtMs !== "number" ||
        !Number.isFinite(dtMs) ||
        dtMs <= 0 ||
        dtMs > GOVERNOR_OUTLIER_MAX_MS
      ) {
        return null;
      }

      samples += 1;
      totalMs += dtMs;

      if (samples < GOVERNOR_SAMPLE_FRAMES) {
        return null;
      }

      evaluated = true;
      const meanMs = totalMs / GOVERNOR_SAMPLE_FRAMES;
      if (meanMs > GOVERNOR_STEP_DOWN_MEAN_MS) {
        const next = stepDownQuality(quality);
        if (next !== quality) {
          quality = next;
          return quality;
        }
      }

      return null;
    },

    hasEvaluated(): boolean {
      return evaluated;
    },

    reset(): void {
      quality = initialQuality;
      samples = 0;
      totalMs = 0;
      evaluated = false;
    },
  };
}
