/* Sounds by TypeUI — project-local sound engine.
   Synthesizes interface cues with browser Web Audio and supports an optional
   embedded TypeUI recording. No packages, network requests, or external runtime. API: preload, play, startContinuous, bind, setEnabled,
   setVolume, sounds. Keep this file inside the application that uses it. */

export type SoundName = "velvetindex";

export const sounds: SoundName[] = ["velvetindex"];

/* ---- global state (your app owns persistence of these) ---- */
let enabled = true;
let master = 0.5;
let ctx: AudioContext | null = null;
const activeContinuous = new Set<() => void>();
const activeMedia = new Set<{ audio: HTMLAudioElement; localVolume: number }>();
const activeRecordedBuffers = new Set<{
  name: SoundName;
  source: AudioBufferSourceNode;
  gain: GainNode;
  localVolume: number;
}>();
const recordedAudioTemplates = new Map<SoundName, HTMLAudioElement>();
const recordedAudioBuffers = new Map<SoundName, AudioBuffer>();
const recordedAudioLoads = new Map<SoundName, Promise<void>>();
const recordedNormalizationGains = new Map<SoundName, number>();
const normalizedOutputs = new WeakMap<AudioContext, AudioNode>();
const RECORDED_PERCEPTUAL_TRIMS: Partial<Record<SoundName, number>> = {};
const RECORDED_CONTINUOUS: Partial<Record<SoundName, string>> = {};
const RECORDED_ONE_SHOTS: Partial<Record<SoundName, string>> = {};
const RECORDED_START_OFFSETS: Partial<Record<SoundName, number>> = {};
const RECORDED_PLAYBACK_RATES: Partial<Record<SoundName, number>> = {};
const RECORDED_PLAY_DURATIONS: Partial<Record<SoundName, number>> = {};
type ToggleClip = { offset: number; duration: number };
const RECORDED_TOGGLE_CLIPS: Partial<
  Record<SoundName, { on: ToggleClip; off: ToggleClip }>
> = {};
const RAPID_HOVER_CUES = new Set<SoundName>([]);
const SHAPED_RECORDED_CUES = new Set<SoundName>([]);
const RETRIGGERABLE_RECORDED_CUES = new Set<SoundName>([]);

export function setEnabled(on: boolean): void {
  enabled = on;
  if (!on) {
    [...activeContinuous].forEach((stop) => stop());
    activeMedia.forEach(({ audio }) => {
      audio.pause();
      audio.currentTime = 0;
    });
    activeMedia.clear();
    activeRecordedBuffers.forEach(({ source }) => {
      try {
        source.stop();
      } catch {}
    });
    activeRecordedBuffers.clear();
  }
}

export function setVolume(v: number): void {
  master = Math.min(1, Math.max(0, v));
  activeMedia.forEach(({ audio, localVolume }) => {
    audio.volume = Math.min(1, localVolume * master);
  });
  activeRecordedBuffers.forEach(({ gain, localVolume }) => {
    gain.gain.value = localVolume * master;
  });
}

function audioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null; // SSR-safe
  type WithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? (window as WithWebkit).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

function normalizedOutput(c: AudioContext): AudioNode {
  const existing = normalizedOutputs.get(c);
  if (existing) return existing;
  const leveler = c.createDynamicsCompressor();
  leveler.threshold.value = -34;
  leveler.knee.value = 20;
  leveler.ratio.value = 6;
  leveler.attack.value = 0.003;
  leveler.release.value = 0.18;
  const makeup = c.createGain();
  makeup.gain.value = 1.6;
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.08;
  leveler.connect(makeup).connect(limiter).connect(c.destination);
  normalizedOutputs.set(c, leveler);
  return leveler;
}

function measureNormalizationGain(buffer: AudioBuffer): number {
  const blockSize = Math.max(128, Math.round(buffer.sampleRate * 0.02));
  const blockLevels: number[] = [];
  for (let offset = 0; offset < buffer.length; offset += blockSize) {
    const end = Math.min(buffer.length, offset + blockSize);
    let energy = 0;
    let samples = 0;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = offset; index < end; index += 1) {
        energy += data[index] * data[index];
        samples += 1;
      }
    }
    const rms = samples ? Math.sqrt(energy / samples) : 0;
    if (rms > 0.002) blockLevels.push(rms);
  }
  if (!blockLevels.length) return 1;
  blockLevels.sort((a, b) => a - b);
  const loudBlocks = blockLevels.slice(Math.floor(blockLevels.length * 0.65));
  const representative =
    loudBlocks.reduce((sum, level) => sum + level, 0) / loudBlocks.length;
  return Math.min(12, Math.max(0.25, 0.052 / Math.max(0.001, representative)));
}

export async function unlock(): Promise<boolean> {
  const c = audioCtx();
  if (!c) return false;
  if (c.state !== "running") {
    try {
      await c.resume();
    } catch {}
  }
  return (c.state as AudioContextState) === "running";
}

export function preload(name: SoundName): void {
  const source = RECORDED_ONE_SHOTS[name] ?? RECORDED_CONTINUOUS[name];
  if (!source || typeof Audio === "undefined") return;
  if (!recordedAudioTemplates.has(name)) {
    const audio = new Audio(source);
    audio.preload = "auto";
    audio.load();
    recordedAudioTemplates.set(name, audio);
  }
  const c = audioCtx();
  if (!c || recordedAudioBuffers.has(name) || recordedAudioLoads.has(name))
    return;
  const load = fetch(source)
    .then((response) => {
      if (!response.ok) throw new Error(`Unable to preload ${name}`);
      return response.arrayBuffer();
    })
    .then((data) => c.decodeAudioData(data))
    .then((buffer) => {
      recordedAudioBuffers.set(name, buffer);
      recordedNormalizationGains.set(name, measureNormalizationGain(buffer));
    })
    .catch(() => {})
    .finally(() => {
      recordedAudioLoads.delete(name);
    });
  recordedAudioLoads.set(name, load);
}

/* ---- primitives ---- */
type ToneOpts = {
  freq: number;
  to?: number;
  type?: OscillatorType;
  at?: number;
  dur?: number;
  attack?: number;
  gain?: number;
};

function tone(c: AudioContext, t0: number, o: ToneOpts): void {
  const {
    freq,
    to,
    type = "sine",
    at = 0,
    dur = 0.2,
    attack = 0.005,
    gain = 0.15,
  } = o;
  const osc = c.createOscillator();
  const g = c.createGain();
  const start = t0 + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to)
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(gain * master, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(normalizedOutput(c));
  osc.start(start);
  osc.stop(start + dur + 0.03);
}

function noise(
  c: AudioContext,
  t0: number,
  o: {
    at?: number;
    dur?: number;
    gain?: number;
    type?: BiquadFilterType;
    freq?: number;
    q?: number;
  },
): void {
  const {
    at = 0,
    dur = 0.12,
    gain = 0.08,
    type = "lowpass",
    freq = 1400,
    q = 0.7,
  } = o;
  const start = t0 + at;
  const frames = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, frames, c.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 1337;
  for (let i = 0; i < frames; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    data[i] = (seed / 0x40000000 - 1) * (1 - i / frames);
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(gain * master, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter).connect(g).connect(normalizedOutput(c));
  src.start(start);
  src.stop(start + dur + 0.02);
}

/* ---- the palette: each cue's recipe ---- */
const PLAYERS: Partial<
  Record<SoundName, (c: AudioContext, t: number, v: number) => void>
> = {
  velvetindex(c, t, v) {
    noise(c, t, {
      dur: 0.042,
      gain: 0.036 * v,
      type: "lowpass",
      freq: 680,
      q: 0.65,
    });
    tone(c, t, {
      freq: 310,
      to: 235,
      type: "sine",
      dur: 0.085,
      attack: 0.002,
      gain: 0.065 * v,
    });
    tone(c, t, {
      freq: 940,
      type: "sine",
      at: 0.052,
      dur: 0.075,
      attack: 0.003,
      gain: 0.018 * v,
    });
  },
};

/* ---- play a cue now ---- */
export function play(
  name: SoundName = "velvetindex",
  options?: { volume?: number; toggleState?: boolean },
): void {
  if (!enabled) return;
  const recordedSource = RECORDED_ONE_SHOTS[name];
  if (recordedSource && typeof Audio !== "undefined") {
    preload(name);
    const localVolume =
      Math.min(1, Math.max(0, options?.volume ?? 1)) *
      (recordedNormalizationGains.get(name) ?? 1) *
      (RECORDED_PERCEPTUAL_TRIMS[name] ?? 1);
    const clipPair = RECORDED_TOGGLE_CLIPS[name];
    const clip =
      options?.toggleState === undefined
        ? undefined
        : clipPair?.[options.toggleState ? "on" : "off"];
    const c = audioCtx();
    const buffer = recordedAudioBuffers.get(name);
    if (c && buffer) {
      const activeForCue = [...activeRecordedBuffers].filter(
        (active) => active.name === name,
      );
      if (
        activeForCue.length &&
        !clipPair &&
        !RETRIGGERABLE_RECORDED_CUES.has(name)
      )
        return;
      activeForCue.forEach((active) => {
        try {
          active.source.stop();
        } catch {}
        activeRecordedBuffers.delete(active);
      });
      const source = c.createBufferSource();
      const gain = c.createGain();
      const active = { name, source, gain, localVolume };
      const duration = clip?.duration ?? RECORDED_PLAY_DURATIONS[name];
      const offset = clip?.offset ?? RECORDED_START_OFFSETS[name] ?? 0;
      source.buffer = buffer;
      const playbackRate = RECORDED_PLAYBACK_RATES[name] ?? 1;
      source.playbackRate.value = playbackRate;
      const targetGain = Math.max(0.0001, localVolume * master);
      const envelopeDuration = duration ? duration / playbackRate : undefined;
      if (SHAPED_RECORDED_CUES.has(name) && envelopeDuration) {
        const now = c.currentTime;
        const release = 0.04;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(targetGain, now + 0.006);
        gain.gain.setValueAtTime(
          targetGain,
          now + Math.max(0.012, envelopeDuration - release),
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, now + envelopeDuration);
      } else {
        gain.gain.value = targetGain;
      }
      source.connect(gain).connect(normalizedOutput(c));
      source.addEventListener(
        "ended",
        () => activeRecordedBuffers.delete(active),
        { once: true },
      );
      activeRecordedBuffers.add(active);
      if (duration) source.start(c.currentTime, offset, duration);
      else source.start(c.currentTime, offset);
      return;
    }
    const audio = recordedAudioTemplates.get(name) ?? new Audio(recordedSource);
    if (
      !audio.paused &&
      !audio.ended &&
      !clipPair &&
      !RETRIGGERABLE_RECORDED_CUES.has(name)
    )
      return;
    activeMedia.forEach((media) => {
      if (media.audio === audio) activeMedia.delete(media);
    });
    audio.pause();
    const offset = clip?.offset ?? RECORDED_START_OFFSETS[name] ?? 0;
    audio.currentTime = offset;
    audio.playbackRate = RECORDED_PLAYBACK_RATES[name] ?? 1;
    const media = { audio, localVolume };
    audio.preload = "auto";
    audio.volume = Math.min(1, localVolume * master);
    let stopTimer: ReturnType<typeof setTimeout> | null = null;
    const release = () => {
      if (stopTimer) clearTimeout(stopTimer);
      activeMedia.delete(media);
    };
    audio.addEventListener("ended", release, { once: true });
    audio.addEventListener("error", release, { once: true });
    activeMedia.add(media);
    void audio.play().catch(release);
    const duration = clip?.duration ?? RECORDED_PLAY_DURATIONS[name];
    if (duration) {
      stopTimer = setTimeout(() => {
        audio.pause();
        audio.currentTime = offset;
        release();
      }, (duration / (RECORDED_PLAYBACK_RATES[name] ?? 1)) * 1000);
    }
    return;
  }
  const player = PLAYERS[name];
  if (!player) return; // invalid name -> silent no-op
  const c = audioCtx();
  if (!c) return; // no Web Audio -> silent no-op
  const vol = options?.volume ?? 1;
  try {
    player(c, c.currentTime, Math.min(1, Math.max(0, vol)));
  } catch {
    /* blocked autoplay -> no-op */
  }
}

/* Seamless loading or held-input texture; call the returned function on completion,
   release, cancellation, focus loss, and component unmount. */
export function startContinuous(
  name: SoundName = "velvetindex",
  options?: { volume?: number },
): () => void {
  type Profile = {
    tones: Array<[number, OscillatorType, number]>;
    noise?: [BiquadFilterType, number, number, number, number];
    motion: number;
    depth: number;
    level: number;
    accent?: "processing" | "ai" | "sweep" | "route" | "weave" | "index";
  };
  if (!enabled) return () => {};
  const recordedContinuousSource = RECORDED_CONTINUOUS[name];
  if (recordedContinuousSource) {
    if (typeof Audio === "undefined") return () => {};
    preload(name);
    const requestedVolume = Math.min(1, Math.max(0, options?.volume ?? 1));
    const c = audioCtx();
    const buffer = recordedAudioBuffers.get(name);
    const localVolume =
      requestedVolume *
      (buffer ? (recordedNormalizationGains.get(name) ?? 1) : 1) *
      (RECORDED_PERCEPTUAL_TRIMS[name] ?? 1);
    if (c?.state === "running" && buffer) {
      const source = c.createBufferSource();
      const gain = c.createGain();
      const active = { name, source, gain, localVolume };
      const startOffset = RECORDED_START_OFFSETS[name] ?? 0;
      source.buffer = buffer;
      source.playbackRate.value = RECORDED_PLAYBACK_RATES[name] ?? 1;
      const shouldLoop = true;
      source.loop = shouldLoop;
      source.loopStart = startOffset;
      if (shouldLoop) source.loopEnd = buffer.duration;
      const targetGain = Math.max(0.0001, localVolume * master);
      gain.gain.value = targetGain;
      source.connect(gain).connect(normalizedOutput(c));
      let stopped = false;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        activeContinuous.delete(stop);
        activeRecordedBuffers.delete(active);
        const now = c.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        setTimeout(() => {
          try {
            source.stop();
          } catch {}
        }, 50);
      };
      source.addEventListener(
        "ended",
        () => activeRecordedBuffers.delete(active),
        { once: true },
      );
      activeContinuous.add(stop);
      activeRecordedBuffers.add(active);
      source.start(c.currentTime, startOffset);
      return stop;
    }
    const audio =
      recordedAudioTemplates.get(name) ?? new Audio(recordedContinuousSource);
    const media = { audio, localVolume };
    const shouldLoop = true;
    audio.loop = shouldLoop;
    audio.preload = "auto";
    audio.playbackRate = RECORDED_PLAYBACK_RATES[name] ?? 1;
    audio.currentTime = RECORDED_START_OFFSETS[name] ?? 0;
    audio.volume = Math.min(1, localVolume * master);
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      activeContinuous.delete(stop);
      activeMedia.delete(media);
      audio.pause();
      audio.currentTime = RECORDED_START_OFFSETS[name] ?? 0;
    };
    activeContinuous.add(stop);
    activeMedia.add(media);
    void audio.play().catch(stop);
    return stop;
  }
  const profiles: Partial<Record<SoundName, Profile>> = {};
  const profile = profiles[name];
  const c = audioCtx();
  if (!profile || !c) return () => {};

  try {
    const now = c.currentTime;
    const root = c.createGain();
    const motion = c.createGain();
    const lfo = c.createOscillator();
    const lfoDepth = c.createGain();
    const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];
    const localVolume = Math.min(1, Math.max(0, options?.volume ?? 1));
    const target = Math.max(0.0001, localVolume * master * profile.level);
    root.gain.setValueAtTime(0.0001, now);
    root.gain.exponentialRampToValueAtTime(target, now + 0.16);
    motion.gain.value = 0.72;
    lfo.type = "sine";
    lfo.frequency.value = profile.motion;
    lfoDepth.gain.value = profile.depth;
    lfo.connect(lfoDepth).connect(motion.gain);
    const panner = c.createStereoPanner();
    const panLfo = c.createOscillator();
    const panDepth = c.createGain();
    panLfo.frequency.value = 0.045;
    panDepth.gain.value = 0.16;
    panLfo.connect(panDepth).connect(panner.pan);
    motion.connect(panner).connect(root).connect(normalizedOutput(c));

    profile.tones.forEach(([frequency, type, gain]) => {
      const osc = c.createOscillator();
      const carrierGain = c.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      carrierGain.gain.value = gain;
      osc.connect(carrierGain).connect(motion);
      osc.start(now);
      sources.push(osc);
    });

    if (profile.noise) {
      const [type, frequency, q, filterDepth, filterRate] = profile.noise;
      const frames = c.sampleRate * 2;
      const buffer = c.createBuffer(1, frames, c.sampleRate);
      const values = buffer.getChannelData(0);
      let seed = 1741;
      for (let i = 0; i < frames; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        values[i] = seed / 0x40000000 - 1;
      }
      const noiseSource = c.createBufferSource();
      const filter = c.createBiquadFilter();
      const noiseGain = c.createGain();
      const filterLfo = c.createOscillator();
      const filterLfoDepth = c.createGain();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = q;
      filterLfo.frequency.value = filterRate;
      filterLfoDepth.gain.value = filterDepth;
      filterLfo.connect(filterLfoDepth).connect(filter.frequency);
      noiseGain.gain.value = 0.32;
      noiseSource.connect(filter).connect(noiseGain).connect(motion);
      noiseSource.start(now);
      filterLfo.start(now);
      sources.push(noiseSource, filterLfo);
    }

    lfo.start(now);
    panLfo.start(now);
    sources.push(panLfo);

    let accentTimer: ReturnType<typeof setInterval> | undefined;
    if (profile.accent === "index") {
      const startedAt = c.currentTime;
      let step = 0;
      const playIndexChime = () => {
        const elapsed = Math.max(0, c.currentTime - startedAt);
        const progress = 1 - Math.exp(-elapsed / 4.5);
        const frequency = 360 + 1280 * progress;
        const at = c.currentTime;
        [1, 2.01].forEach((ratio, harmonic) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          const pan = c.createStereoPanner();
          osc.type = "sine";
          osc.frequency.setValueAtTime(frequency * ratio, at);
          gain.gain.setValueAtTime(0.0001, at);
          const highPitchTaper = Math.max(0.12, 1 - progress * 1.5);
          gain.gain.exponentialRampToValueAtTime(
            (harmonic ? 0.018 : 0.075) * highPitchTaper,
            at + 0.008,
          );
          gain.gain.exponentialRampToValueAtTime(
            0.0001,
            at + (harmonic ? 0.16 : 0.24),
          );
          pan.pan.value = ((step % 5) - 2) * 0.28;
          osc.connect(gain).connect(pan).connect(root);
          osc.start(at);
          osc.stop(at + 0.26);
        });
        step += 1;
      };
      playIndexChime();
      accentTimer = setInterval(playIndexChime, 290);
    } else if (profile.accent) {
      const rise =
        profile.accent === "processing"
          ? {
              from: 150,
              to: 1320,
              time: 2.8,
              gain: 0.09,
              type: "triangle" as OscillatorType,
              harmony: 1.5,
            }
          : profile.accent === "ai"
            ? {
                from: 220,
                to: 1680,
                time: 3.2,
                gain: 0.072,
                type: "sine" as OscillatorType,
                harmony: 2,
              }
            : profile.accent === "sweep"
              ? {
                  from: 110,
                  to: 1440,
                  time: 3.8,
                  gain: 0.078,
                  type: "sine" as OscillatorType,
                  harmony: 1.25,
                }
              : profile.accent === "route"
                ? {
                    from: 280,
                    to: 1880,
                    time: 3,
                    gain: 0.068,
                    type: "triangle" as OscillatorType,
                    harmony: 1.5,
                  }
                : profile.accent === "weave"
                  ? {
                      from: 180,
                      to: 1520,
                      time: 4.2,
                      gain: 0.07,
                      type: "sine" as OscillatorType,
                      harmony: 1.333,
                    }
                  : {
                      from: 320,
                      to: 1760,
                      time: 4.8,
                      gain: 0.06,
                      type: "sine" as OscillatorType,
                      harmony: 1.25,
                    };
      [1, rise.harmony].forEach((ratio, voice) => {
        const riseOsc = c.createOscillator();
        const riseGain = c.createGain();
        riseOsc.type = rise.type;
        riseOsc.frequency.setValueAtTime(rise.from * ratio, now);
        riseOsc.frequency.setTargetAtTime(rise.to * ratio, now, rise.time);
        riseGain.gain.setValueAtTime(0.0001, now);
        riseGain.gain.exponentialRampToValueAtTime(
          rise.gain * (voice ? 0.28 : 1),
          now + 0.12,
        );
        riseGain.gain.setTargetAtTime(
          rise.gain * (voice ? 0.03 : 0.12),
          now + 0.6,
          0.7,
        );
        riseOsc.connect(riseGain).connect(motion);
        riseOsc.start(now);
        sources.push(riseOsc);
      });
    }
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      activeContinuous.delete(stop);
      if (accentTimer) clearInterval(accentTimer);
      const end = c.currentTime + 0.16;
      root.gain.cancelScheduledValues(c.currentTime);
      root.gain.setValueAtTime(Math.max(0.0001, root.gain.value), c.currentTime);
      root.gain.exponentialRampToValueAtTime(0.0001, end);
      sources.forEach((source) => source.stop(end + 0.02));
      lfo.stop(end + 0.02);
      setTimeout(() => root.disconnect(), 220);
    };
    activeContinuous.add(stop);
    return stop;
  } catch {
    return () => {};
  }
}

/* ---- declarative binding: delegate data-sound-{hover,press,select,toggle,typing} ---- */
const DEFAULT_CUE: Record<string, SoundName> = {
  hover: "velvetindex",
  press: "velvetindex",
  select: "velvetindex",
  toggle: "velvetindex",
  typing: "velvetindex",
};
let boundDoc = false;
let lastHoverEl: Element | null = null;
let lastHoverAt = 0;

function elementVolume(el: Element): { volume: number } | undefined {
  const raw = el.getAttribute("data-sound-volume");
  if (raw === null || raw.trim() === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value)
    ? { volume: Math.min(1, Math.max(0, value)) }
    : undefined;
}

export function bind(root?: ParentNode): void {
  if (typeof document === "undefined") return; // SSR no-op
  const target: Document | Element = (root ?? document) as Document | Element;
  if (!root) {
    if (boundDoc) return;
    boundDoc = true;
  }
  const fireFor = (attr: string, e: Event, fine: boolean) => {
    if (fine && (e as PointerEvent).pointerType === "touch") return;
    const el = (e.target as Element | null)?.closest?.(
      "[data-sound-" + attr + "]",
    );
    if (!el) return;
    const fire = () => {
      const volume = elementVolume(el);
      const checked =
        el instanceof HTMLInputElement
          ? el.checked
          : el.getAttribute("aria-checked") === "true";
      const isCheckbox =
        (el instanceof HTMLInputElement &&
          el.type === "checkbox" &&
          el.getAttribute("role") !== "switch") ||
        el.getAttribute("role") === "checkbox";
      if (attr === "toggle" && isCheckbox && !checked) return;
      play(
        (el.getAttribute("data-sound-" + attr) ||
          DEFAULT_CUE[attr]) as SoundName,
        attr === "toggle" ? { ...volume, toggleState: checked } : volume,
      );
    };
    if (attr === "toggle") queueMicrotask(fire);
    else fire();
  };
  target.addEventListener("pointerover", (e) => {
    if ((e as PointerEvent).pointerType === "touch") return;
    const el =
      (e.target as Element | null)?.closest?.("[data-sound-hover]") ?? null;
    if (!el) {
      lastHoverEl = null;
      return;
    }
    if (el === lastHoverEl) return;
    lastHoverEl = el;
    const cue = (el.getAttribute("data-sound-hover") ||
      DEFAULT_CUE.hover) as SoundName;
    const now = Date.now();
    if (!RAPID_HOVER_CUES.has(cue) && now - lastHoverAt < 150) return; // throttle ambient hover cues
    lastHoverAt = now;
    play(cue, elementVolume(el));
  });
  target.addEventListener("pointerdown", (e) => fireFor("press", e, false));
  target.addEventListener("click", (e) => fireFor("select", e, false));
  target.addEventListener("click", (e) => fireFor("toggle", e, false));
  target.addEventListener("keydown", (e) => {
    const key = e as KeyboardEvent;
    if (key.metaKey || key.ctrlKey || key.altKey) return;
    if (
      key.key.length !== 1 &&
      !["Backspace", "Delete", "Enter"].includes(key.key)
    )
      return;
    if (key.repeat) return;
    void unlock();
    fireFor("typing", e, false);
  });
}
