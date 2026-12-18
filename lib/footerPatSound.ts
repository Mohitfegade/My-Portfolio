"use client";

/**
 * Random non-repeating pat sound player for the footer wordmark letters.
 * Preloads `/sounds/Pat1.mp3`, `/sounds/Pat2.mp3`, and `/sounds/pat3.mp3`
 * into decoded Web Audio buffers for zero-latency overlapping playback on
 * rapid letter hovers, with an HTMLAudioElement pool fallback.
 */

export const PAT_SOUND_SRCS = [
  "/sounds/Pat1.mp3",
  "/sounds/Pat2.mp3",
  "/sounds/pat3.mp3",
] as const;

const SOUND_VOLUME = 0.65;
const MAX_CONCURRENT_VOICES = 8;
const SAME_INDEX_COOLDOWN_MS = 80;

let audioCtx: AudioContext | null = null;
let preloadStarted = false;
let lastPatIdx = -1;
let lastTriggeredLetterIdx = -1;
let lastTriggeredAtMs = 0;
let activeVoices = 0;

const rawBytes = new Map<number, ArrayBuffer>();
const decodedBuffers = new Map<number, AudioBuffer>();
const audioPools = new Map<number, HTMLAudioElement[]>();

function ensureAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    type WithWebkit = typeof window & {
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = window.AudioContext ?? (window as WithWebkit).webkitAudioContext;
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

/**
 * Picks a random index in PAT_SOUND_SRCS guaranteed to differ from `lastPatIdx`.
 */
export function pickNextPatIndex(): number {
  const count = PAT_SOUND_SRCS.length;
  if (count <= 1) return 0;
  if (lastPatIdx < 0 || lastPatIdx >= count) {
    lastPatIdx = Math.floor(Math.random() * count);
    return lastPatIdx;
  }
  const step = 1 + Math.floor(Math.random() * (count - 1));
  lastPatIdx = (lastPatIdx + step) % count;
  return lastPatIdx;
}

function loadFallbackPool(index: number): void {
  if (typeof Audio === "undefined" || audioPools.has(index)) return;
  const src = PAT_SOUND_SRCS[index];
  const pool: HTMLAudioElement[] = [];
  for (let i = 0; i < 3; i += 1) {
    try {
      const el = new Audio(src);
      el.preload = "auto";
      el.volume = SOUND_VOLUME;
      pool.push(el);
    } catch {
      break;
    }
  }
  audioPools.set(index, pool);
}

/**
 * Starts fetching pat audio bytes in the background once the footer wordmark renders.
 */
export function preloadPatSounds(): void {
  if (typeof window === "undefined" || preloadStarted) return;
  preloadStarted = true;

  PAT_SOUND_SRCS.forEach((src, index) => {
    loadFallbackPool(index);
    void fetch(src)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (buf) rawBytes.set(index, buf);
      })
      .catch(() => {});
  });
}

function playDecoded(ctx: AudioContext, buffer: AudioBuffer): void {
  if (activeVoices >= MAX_CONCURRENT_VOICES) return;
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = SOUND_VOLUME;
    source.connect(gain);
    gain.connect(ctx.destination);

    activeVoices += 1;
    source.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      source.disconnect();
      gain.disconnect();
    };
    source.start(0);
  } catch {
    activeVoices = Math.max(0, activeVoices - 1);
  }
}

function playFallback(index: number): void {
  if (activeVoices >= MAX_CONCURRENT_VOICES) return;
  loadFallbackPool(index);
  const pool = audioPools.get(index);
  const template = pool?.find((el) => el.paused || el.ended) ?? pool?.[0];
  if (!template) return;

  try {
    template.currentTime = 0;
    template.volume = SOUND_VOLUME;
    activeVoices += 1;
    const release = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      template.removeEventListener("ended", release);
      template.removeEventListener("error", release);
    };
    template.addEventListener("ended", release);
    template.addEventListener("error", release);

    const promise = template.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch(() => {
        release();
      });
    }
  } catch {
    activeVoices = Math.max(0, activeVoices - 1);
  }
}

/**
 * Plays a random pat sound distinct from the previous one whenever a footer letter is hovered.
 */
export function playRandomPatSound(letterIndex: number): void {
  if (typeof window === "undefined") return;

  const now = performance.now();
  if (
    letterIndex === lastTriggeredLetterIdx &&
    now - lastTriggeredAtMs < SAME_INDEX_COOLDOWN_MS
  ) {
    return;
  }
  lastTriggeredLetterIdx = letterIndex;
  lastTriggeredAtMs = now;

  preloadPatSounds();
  const patIdx = pickNextPatIndex();
  const ctx = ensureAudioContext();
  const cachedBuffer = decodedBuffers.get(patIdx);

  if (ctx && cachedBuffer) {
    playDecoded(ctx, cachedBuffer);
    return;
  }

  if (ctx) {
    const bytes = rawBytes.get(patIdx);
    if (bytes) {
      void ctx
        .decodeAudioData(bytes.slice(0))
        .then((decoded) => {
          decodedBuffers.set(patIdx, decoded);
          playDecoded(ctx, decoded);
        })
        .catch(() => {
          playFallback(patIdx);
        });
      return;
    }

    // First hover before fetch finishes: play fallback immediately and warm decode for subsequent letters
    playFallback(patIdx);
    void fetch(PAT_SOUND_SRCS[patIdx])
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (!buf) return null;
        rawBytes.set(patIdx, buf);
        return ctx.decodeAudioData(buf.slice(0));
      })
      .then((decoded) => {
        if (decoded) decodedBuffers.set(patIdx, decoded);
      })
      .catch(() => {});
    return;
  }

  playFallback(patIdx);
}
