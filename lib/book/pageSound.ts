"use client";

/**
 * Web Audio + HTMLAudioElement pool sound player for /sounds/PageTurnSound.mp3 (Workstream E5).
 * Lazy-loads ONLY after the visitor's first interaction with the book; stays silent if file is
 * missing/blocked or muted via SoundToggle (`localStorage` persisted inside try/catch).
 */

const SOUND_SRC = "/sounds/PageTurnSound.mp3";
const STORAGE_KEY = "legacy_passport_sound_enabled_v1";
const POOL_SIZE = 3;
const TAB_CHAIN_CAP = 3;
const TAB_CHAIN_WINDOW_MS = 600;

let unlocked = false;
let enabled = true;
let initializedPref = false;
let audioCtx: AudioContext | null = null;
let rawAudioBytes: ArrayBuffer | null = null;
let decodedBuffer: AudioBuffer | null = null;
let fetchPromise: Promise<ArrayBuffer | null> | null = null;
let decodePromise: Promise<AudioBuffer | null> | null = null;
let fileMissing = false;
let warmupListenersAttached = false;

const activeGainNodes = new Set<GainNode>();
const fallbackPool: HTMLAudioElement[] = [];
let fallbackIdx = 0;
let tabSoundTimestamps: number[] = [];

const prefListeners = new Set<() => void>();

function readStoredEnabled(): boolean {
  if (initializedPref) return enabled;
  initializedPref = true;
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "false" || raw === "0") {
      enabled = false;
    } else if (raw === "true" || raw === "1") {
      enabled = true;
    }
  } catch {
    // Ignore storage restriction
  }
  return enabled;
}

export function isPageSoundEnabled(): boolean {
  return readStoredEnabled();
}

export function subscribePageSound(listener: () => void): () => void {
  prefListeners.add(listener);
  return () => {
    prefListeners.delete(listener);
  };
}

export function setPageSoundEnabled(next: boolean): void {
  enabled = Boolean(next);
  initializedPref = true;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    }
  } catch {
    // Ignore storage restriction
  }
  if (!enabled) {
    silenceAllPageSounds();
  }
  for (const l of prefListeners) l();
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctor) {
      try {
        audioCtx = new Ctor();
      } catch {
        audioCtx = null;
      }
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function warmAudioOutputGraph(ctx: AudioContext): void {
  try {
    const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = silent;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore warm-up errors on restricted contexts
  }
}

function fetchSoundBytes(): Promise<ArrayBuffer | null> {
  if (typeof window === "undefined" || fileMissing) {
    return Promise.resolve(null);
  }
  if (rawAudioBytes) {
    return Promise.resolve(rawAudioBytes);
  }
  if (fetchPromise) {
    return fetchPromise;
  }

  fetchPromise = (async () => {
    try {
      const res = await fetch(SOUND_SRC);
      if (!res.ok) {
        fileMissing = true;
        return null;
      }
      const arr = await res.arrayBuffer();
      rawAudioBytes = arr;
      return arr;
    } catch {
      fileMissing = true;
      return null;
    }
  })();

  return fetchPromise;
}

function ensureDecodedBuffer(ctx: AudioContext | null): Promise<AudioBuffer | null> {
  if (fileMissing) return Promise.resolve(null);
  if (decodedBuffer) return Promise.resolve(decodedBuffer);
  if (decodePromise) return decodePromise;

  if (!ctx) {
    void fetchSoundBytes().then((arr) => {
      if (!arr || fileMissing || fallbackPool.length > 0) return;
      for (let i = 0; i < POOL_SIZE; i++) {
        try {
          const el = new Audio(SOUND_SRC);
          el.preload = "auto";
          el.volume = 0.6;
          fallbackPool.push(el);
        } catch {
          break;
        }
      }
    });
    return Promise.resolve(null);
  }

  decodePromise = (async () => {
    try {
      const arr = await fetchSoundBytes();
      if (!arr) return null;
      const decoded = await ctx.decodeAudioData(arr.slice(0));
      decodedBuffer = decoded;
      return decoded;
    } catch {
      decodePromise = null;
      return null;
    }
  })();

  return decodePromise;
}

function removeWarmupListeners(): void {
  if (!warmupListenersAttached || typeof window === "undefined") return;
  warmupListenersAttached = false;
  window.removeEventListener("pointerdown", handleFirstGestureWarmup, true);
  window.removeEventListener("keydown", handleFirstGestureWarmup, true);
  window.removeEventListener("focus", handleFirstFocusWarmup, true);
}

function handleFirstGestureWarmup(): void {
  preloadPageSoundOnGesture();
}

function handleFirstFocusWarmup(): void {
  if (typeof window === "undefined" || fileMissing) return;
  void fetchSoundBytes();
  const nav = typeof navigator !== "undefined"
    ? (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
    : undefined;
  if (nav?.userActivation?.hasBeenActive || unlocked) {
    const ctx = ensureAudioContext();
    if (ctx) {
      void ensureDecodedBuffer(ctx);
    }
  }
}

function attachWarmupListeners(): void {
  if (warmupListenersAttached || typeof window === "undefined") return;
  warmupListenersAttached = true;
  window.addEventListener("pointerdown", handleFirstGestureWarmup, {
    capture: true,
    passive: true,
  });
  window.addEventListener("keydown", handleFirstGestureWarmup, {
    capture: true,
    passive: true,
  });
  window.addEventListener("focus", handleFirstFocusWarmup, {
    capture: true,
    passive: true,
  });
}

if (typeof window !== "undefined") {
  attachWarmupListeners();
}

/**
 * Unlocks, warms, & decodes /sounds/PageTurnSound.mp3 on the first explicit interaction
 * (`pointerdown` / `keydown` / active `focus`) so the very first click plays without an audio hitch.
 */
export function preloadPageSoundOnGesture(): void {
  if (typeof window === "undefined" || fileMissing) return;
  const wasUnlocked = unlocked;
  unlocked = true;
  removeWarmupListeners();

  const ctx = ensureAudioContext();
  if (ctx && !wasUnlocked) {
    warmAudioOutputGraph(ctx);
  }
  void ensureDecodedBuffer(ctx);
}

export function silenceAllPageSounds(): void {
  const ctx = audioCtx;
  if (ctx) {
    for (const gain of activeGainNodes) {
      try {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.12);
      } catch {
        // Ignore cleanup
      }
    }
    activeGainNodes.clear();
  }
  for (const el of fallbackPool) {
    try {
      el.pause();
      el.currentTime = 0;
    } catch {
      // Ignore cleanup
    }
  }
}

export interface PlayTurnOptions {
  speed?: number; // normalized 0..1
  isCover?: boolean;
  isTabChain?: boolean;
}

/**
 * Plays PageTurnSound.mp3 once per user-initiated turn with speed-scaled pitch,
 * heavier 0.85 cover rate, and overlap safety (max 3 per 600ms on tab jumps).
 */
export function playPageTurnSound({
  speed = 0.5,
  isCover = false,
  isTabChain = false,
}: PlayTurnOptions = {}): { cancel: () => void } {
  const noop = { cancel: () => {} };
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    document.hidden ||
    !unlocked ||
    !readStoredEnabled() ||
    fileMissing
  ) {
    return noop;
  }

  if (isTabChain) {
    const now = performance.now();
    tabSoundTimestamps = tabSoundTimestamps.filter(
      (t) => now - t < TAB_CHAIN_WINDOW_MS,
    );
    if (tabSoundTimestamps.length >= TAB_CHAIN_CAP) {
      return noop;
    }
    tabSoundTimestamps.push(now);
  }

  const clampedSpeed = Math.min(1, Math.max(0, speed));
  const jitter = 0.96 + Math.random() * 0.08; // ±4%
  const baseRate = isCover ? 0.85 : 0.96 + 0.2 * clampedSpeed;
  const playbackRate = baseRate * jitter;

  const ctx = ensureAudioContext();
  const playFromBuffer = (
    targetCtx: AudioContext,
    buf: AudioBuffer,
  ): { cancel: () => void } => {
    try {
      const src = targetCtx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;

      const gain = targetCtx.createGain();
      gain.gain.value = 0.6;
      activeGainNodes.add(gain);

      src.connect(gain);
      gain.connect(targetCtx.destination);
      src.onended = () => {
        activeGainNodes.delete(gain);
      };
      src.start();

      return {
        cancel: () => {
          try {
            const now = targetCtx.currentTime;
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(gain.gain.value, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.12);
            src.stop(now + 0.125);
          } catch {
            // Ignore cancel errors
          }
        },
      };
    } catch {
      return noop;
    }
  };

  if (ctx && decodedBuffer) {
    return playFromBuffer(ctx, decodedBuffer);
  }

  if (ctx) {
    let cancelled = false;
    let activeHandle: { cancel: () => void } | null = null;
    void ensureDecodedBuffer(ctx).then((buf) => {
      if (cancelled || !buf || document.hidden || !readStoredEnabled()) return;
      activeHandle = playFromBuffer(ctx, buf);
    });
    return {
      cancel: () => {
        cancelled = true;
        activeHandle?.cancel();
      },
    };
  }

  // Fallback HTMLAudio pool of 3 elements
  if (fallbackPool.length === 0 && !fileMissing) {
    for (let i = 0; i < POOL_SIZE; i++) {
      try {
        const el = new Audio(SOUND_SRC);
        el.preload = "auto";
        el.volume = 0.6;
        fallbackPool.push(el);
      } catch {
        break;
      }
    }
  }

  const el = fallbackPool[fallbackIdx % Math.max(1, fallbackPool.length)];
  fallbackIdx += 1;
  if (!el) return noop;

  try {
    el.pause();
    el.currentTime = 0;
    el.volume = 0.6;
    el.playbackRate = playbackRate;
    void el.play().catch(() => {});
  } catch {
    return noop;
  }

  return {
    cancel: () => {
      try {
        const startVol = el.volume;
        const t0 = performance.now();
        const fade = () => {
          const frac = Math.min(1, (performance.now() - t0) / 120);
          el.volume = Math.max(0, startVol * (1 - frac));
          if (frac < 1) requestAnimationFrame(fade);
          else {
            el.pause();
            el.currentTime = 0;
            el.volume = 0.6;
          }
        };
        requestAnimationFrame(fade);
      } catch {
        // Ignore cancel
      }
    },
  };
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      silenceAllPageSounds();
    }
  });
}
