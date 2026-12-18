"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import * as turnMath from "@/lib/book/turnMath";
import {
  TURN,
  castShadow,
  creaseOpacity,
  spineAngleDeg,
  type Dir,
  type SliceTx,
} from "@/lib/book/turnMath";
import {
  prepareSanitizedClone,
  waitForDecodedImages,
} from "@/components/book/leafClone";
import "./leaf.css";

export interface TurningLeafFrameMetrics {
  p: number;
  dir: Dir;
  edgeX: number;
  shadowW: number;
  shadowO: number;
  creaseO: number;
}

export interface TurningLeafMountOptions {
  sliceCount?: number;
  perSliceShade?: boolean;
  specularEnabled?: boolean;
  rigidLeaf?: boolean;
  showOutlines?: boolean;
}

export interface TurningLeafFrameOptions {
  perSliceShade?: boolean;
  specularEnabled?: boolean;
  rigidLeaf?: boolean;
}

export interface TurningLeafHandle {
  mountClones: (
    frontSource: HTMLElement,
    backSource: HTMLElement,
    pageW: number,
    pageH: number,
    density: "soft" | "hard",
    options?: TurningLeafMountOptions,
  ) => Promise<void>;
  applyFrame: (
    p: number,
    dir: Dir,
    pageW: number,
    pageH: number,
    density: "soft" | "hard",
    cornerExtra?: { rotZDeg?: number; extraBendDeg?: number; sagSign?: number },
    options?: TurningLeafFrameOptions,
  ) => TurningLeafFrameMetrics;
  destroy: () => void;
  prebuildLeaf: (
    cacheKey: string,
    frontSource: HTMLElement,
    backSource: HTMLElement,
    pageW: number,
    pageH: number,
    density: "soft" | "hard",
    sliceCount: number,
    options?: TurningLeafMountOptions,
  ) => Promise<void>;
  activateCachedLeaf: (cacheKey: string) => boolean;
  invalidateCache: () => void;
}

interface SliceNodes {
  sliceEl: HTMLDivElement;
  frontShadeEl: HTMLDivElement | null;
  backShadeEl: HTMLDivElement | null;
  frontSpecEl: HTMLDivElement | null;
}

interface BuiltLeaf {
  pageW: number;
  pageH: number;
  density: "soft" | "hard";
  sliceCount: number;
  perSliceShade: boolean;
  specularEnabled: boolean;
  rigidLeaf: boolean;
  sheetEl: HTMLDivElement;
  nodes: SliceNodes[];
  shadeLayerEl: HTMLDivElement | null;
  faceFrontShadeEl: HTMLDivElement | null;
  faceBackShadeEl: HTMLDivElement | null;
}

interface ChordEndpoint {
  endX: number;
  endZ: number;
  liftZ: number;
}

interface ResolvedQuality {
  sliceCount: number;
  perSliceShade: boolean;
  specularEnabled: boolean;
  rigidLeaf: boolean;
  showOutlines: boolean;
}

const MAX_CACHED_LEAVES = 2;

type TurnMathWithF4 = typeof turnMath & {
  sliceMatrix3d?: (tx: SliceTx, cornerRotZ?: number) => string;
};

const turnMathF4 = turnMath as TurnMathWithF4;

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function getPreferredSliceCount(explicitCount?: number): number {
  if (typeof explicitCount === "number" && explicitCount > 0) {
    return Math.max(1, Math.round(explicitCount));
  }
  const highSlices = TURN.SLICES <= 14 ? TURN.SLICES : 14;
  const lowSlices = TURN.SLICES_LOW <= 10 ? TURN.SLICES_LOW : 10;
  if (typeof navigator === "undefined") return highSlices;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 4 || mem <= 4) {
    return lowSlices;
  }
  return highSlices;
}

function resolveQuality(options?: TurningLeafMountOptions): ResolvedQuality {
  const sliceCount = getPreferredSliceCount(options?.sliceCount);
  const rigidLeaf = options?.rigidLeaf ?? sliceCount <= 2;
  const perSliceShade =
    options?.perSliceShade ?? (!rigidLeaf && sliceCount > 10);
  const specularEnabled =
    options?.specularEnabled ?? (!rigidLeaf && sliceCount > 10);

  return {
    sliceCount,
    perSliceShade,
    specularEnabled,
    rigidLeaf,
    showOutlines: Boolean(options?.showOutlines),
  };
}

function localSliceMatrix3d(tx: SliceTx, cornerRotZ = 0): string {
  const radY = (tx.rotYDeg * Math.PI) / 180;
  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);

  if (cornerRotZ === 0) {
    return `matrix3d(${cosY.toFixed(5)},0,${(-sinY).toFixed(5)},0,0,1,0,0,${sinY.toFixed(5)},0,${cosY.toFixed(5)},0,${tx.x.toFixed(2)},0,${tx.z.toFixed(2)},1)`;
  }

  const radZ = (cornerRotZ * Math.PI) / 180;
  const cosZ = Math.cos(radZ);
  const sinZ = Math.sin(radZ);
  const m11 = cosY * cosZ;
  const m12 = sinZ;
  const m13 = -sinY * cosZ;
  const m21 = -cosY * sinZ;
  const m22 = cosZ;
  const m23 = sinY * sinZ;

  return `matrix3d(${m11.toFixed(5)},${m12.toFixed(5)},${m13.toFixed(5)},0,${m21.toFixed(5)},${m22.toFixed(5)},${m23.toFixed(5)},0,${sinY.toFixed(5)},0,${cosY.toFixed(5)},0,${tx.x.toFixed(2)},0,${tx.z.toFixed(2)},1)`;
}

const formatSliceMatrix3d = turnMathF4.sliceMatrix3d ?? localSliceMatrix3d;

function ensureSliceBuffer(buf: SliceTx[], count: number): void {
  while (buf.length < count) {
    buf.push({
      x: 0,
      z: 0,
      rotYDeg: 0,
      rotXDeg: 0,
      shade: 1,
      spec: 0,
    });
  }
}

function computeSliceTransformsInto(
  out: SliceTx[],
  chordOut: ChordEndpoint,
  p: number,
  dir: Dir,
  pageW: number,
  count: number,
  density: "soft" | "hard",
  cornerExtra: { extraBendDeg?: number; sagSign?: number } | undefined,
  rigidLeaf: boolean,
): void {
  const cp = clamp01(p);
  const sliceW = pageW / count;
  const baseDeg = spineAngleDeg(cp, dir);
  const sinPiP = Math.sin(Math.PI * cp);

  const maxBend = rigidLeaf
    ? 0
    : density === "hard"
      ? 3 * Math.pow(sinPiP, 0.9)
      : (TURN.BEND_DEG + (cornerExtra?.extraBendDeg ?? 0)) *
        Math.pow(sinPiP, 0.9);

  const liftZ =
    (density === "hard" ? TURN.LIFT_W * 1.15 : TURN.LIFT_W) * pageW * sinPiP;

  const lx = -0.42;
  const ly = -0.35;
  const lz = 0.84;

  let curX = 0;
  let curZ = liftZ;

  for (let i = 0; i < count; i++) {
    const sMid = (i + 0.5) / count;
    const bendOffset = rigidLeaf
      ? 0
      : dir * maxBend * Math.pow(sMid, TURN.BEND_POWER);
    const rotYDeg = baseDeg + bendOffset;
    const radY = (rotYDeg * Math.PI) / 180;
    const cosY = Math.cos(radY);
    const sinY = Math.sin(radY);

    const absAngleDeg = Math.abs(rotYDeg);
    const showingBack = absAngleDeg > 90;
    const nx = showingBack ? sinY : -sinY;
    const nz = showingBack ? -cosY : cosY;
    const cosL = Math.max(0, nx * lx + -0.05 * ly + nz * lz);
    const shade = TURN.SHADE_MIN + (1 - TURN.SHADE_MIN) * cosL;

    const distFrom30 = Math.min(
      Math.abs(absAngleDeg - 30),
      Math.abs(absAngleDeg - 150),
    );
    const spec =
      !rigidLeaf && distFrom30 < 22 && sinPiP > 0.04
        ? TURN.SPEC_OPACITY * (1 - distFrom30 / 22)
        : 0;

    const slot = out[i];
    slot.x = curX;
    slot.z = curZ;
    slot.rotYDeg = rotYDeg;
    slot.rotXDeg = 0;
    slot.shade = shade;
    slot.spec = spec;

    curX += sliceW * cosY;
    curZ -= sliceW * sinY;
  }

  chordOut.endX = curX;
  chordOut.endZ = curZ;
  chordOut.liftZ = liftZ;
}

function buildLeafDom(
  frontSource: HTMLElement,
  backSource: HTMLElement,
  pageW: number,
  pageH: number,
  density: "soft" | "hard",
  quality: ResolvedQuality,
): BuiltLeaf {
  const { sliceCount: n, perSliceShade, specularEnabled, rigidLeaf, showOutlines } =
    quality;
  const sliceW = pageW / n;

  const sheetEl = document.createElement("div");
  sheetEl.className = "turning-leaf-sheet";
  sheetEl.style.width = `${pageW}px`;
  sheetEl.style.height = `${pageH}px`;

  // Build pristine master clones once, then replicate across slice strips
  const masterFront = prepareSanitizedClone(frontSource, pageW, pageH, false);
  const masterBack = prepareSanitizedClone(backSource, pageW, pageH, true);

  const frag = document.createDocumentFragment();
  const nodes: SliceNodes[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const isFirst = i === 0;
    const isLast = i === n - 1;
    const seamPad = isLast ? 0 : 0.75;
    const windowW = sliceW + seamPad;

    const sliceEl = document.createElement("div");
    sliceEl.className = isFirst
      ? isLast
        ? "turning-leaf-slice turning-leaf-slice--first turning-leaf-slice--last"
        : "turning-leaf-slice turning-leaf-slice--first"
      : isLast
        ? "turning-leaf-slice turning-leaf-slice--last"
        : "turning-leaf-slice";
    sliceEl.style.width = `${windowW}px`;
    sliceEl.style.height = `${pageH}px`;
    if (showOutlines) {
      sliceEl.style.outline = "1px solid rgba(255, 106, 19, 0.55)";
    }

    // Front strip: columns [i*w, (i+1)*w]
    const frontFace = document.createElement("div");
    frontFace.className = "turning-leaf-face turning-leaf-face--front";

    const frontShift = document.createElement("div");
    frontShift.className = "turning-leaf-shift";
    frontShift.style.left = `${-i * sliceW}px`;
    frontShift.style.width = `${pageW}px`;
    frontShift.style.height = `${pageH}px`;
    frontShift.appendChild(
      isLast ? masterFront : (masterFront.cloneNode(true) as HTMLElement),
    );
    frontFace.appendChild(frontShift);

    let frontShadeEl: HTMLDivElement | null = null;
    if (perSliceShade) {
      frontShadeEl = document.createElement("div");
      frontShadeEl.className = "turning-leaf-shade";
      frontFace.appendChild(frontShadeEl);
    }

    let frontSpecEl: HTMLDivElement | null = null;
    if (specularEnabled) {
      frontSpecEl = document.createElement("div");
      frontSpecEl.className = "turning-leaf-spec";
      frontFace.appendChild(frontSpecEl);
    }

    // Back strip: columns [W - (i+1)*w, W - i*w], pre-rotated 180deg
    const backFace = document.createElement("div");
    backFace.className = "turning-leaf-face turning-leaf-face--back";

    const backOffsetLeft = pageW - (i + 1) * sliceW;
    const backShift = document.createElement("div");
    backShift.className = "turning-leaf-shift";
    backShift.style.left = `${-backOffsetLeft}px`;
    backShift.style.width = `${pageW}px`;
    backShift.style.height = `${pageH}px`;
    backShift.appendChild(
      isLast ? masterBack : (masterBack.cloneNode(true) as HTMLElement),
    );
    backFace.appendChild(backShift);

    let backShadeEl: HTMLDivElement | null = null;
    if (perSliceShade) {
      backShadeEl = document.createElement("div");
      backShadeEl.className = "turning-leaf-shade";
      backFace.appendChild(backShadeEl);
    }

    // Subtle spine board thickness rim on hard cover leaves (8px edge) or rigid paper (2px edge)
    if ((density === "hard" || rigidLeaf) && isLast) {
      const rim = document.createElement("div");
      rim.className = "turning-leaf-rim";
      if (density !== "hard") {
        rim.style.width = "2px";
        rim.style.backgroundColor = "#D8CFC0";
        rim.style.transform = "rotateY(90deg) translateX(1px)";
      }
      sliceEl.appendChild(rim);
    }

    sliceEl.appendChild(frontFace);
    sliceEl.appendChild(backFace);
    frag.appendChild(sliceEl);

    nodes[i] = {
      sliceEl,
      frontShadeEl,
      backShadeEl,
      frontSpecEl,
    };
  }

  let shadeLayerEl: HTMLDivElement | null = null;
  let faceFrontShadeEl: HTMLDivElement | null = null;
  let faceBackShadeEl: HTMLDivElement | null = null;

  if (!perSliceShade) {
    shadeLayerEl = document.createElement("div");
    shadeLayerEl.className = rigidLeaf
      ? "turning-leaf-shade-layer turning-leaf-shade-layer--rigid"
      : "turning-leaf-shade-layer";
    shadeLayerEl.style.width = `${pageW}px`;
    shadeLayerEl.style.height = `${pageH}px`;

    faceFrontShadeEl = document.createElement("div");
    faceFrontShadeEl.className =
      "turning-leaf-face-shade turning-leaf-face-shade--front";

    faceBackShadeEl = document.createElement("div");
    faceBackShadeEl.className =
      "turning-leaf-face-shade turning-leaf-face-shade--back";

    shadeLayerEl.appendChild(faceFrontShadeEl);
    shadeLayerEl.appendChild(faceBackShadeEl);
    frag.appendChild(shadeLayerEl);
  }

  sheetEl.appendChild(frag);

  return {
    pageW,
    pageH,
    density,
    sliceCount: n,
    perSliceShade,
    specularEnabled,
    rigidLeaf,
    sheetEl,
    nodes,
    shadeLayerEl,
    faceFrontShadeEl,
    faceBackShadeEl,
  };
}

function configureHostForLeaf(host: HTMLDivElement, pageW: number, pageH: number): void {
  host.style.width = `${pageW}px`;
  host.style.height = `${pageH}px`;
  host.style.perspective = `${Math.round(TURN.PERSPECTIVE_W * pageW)}px`;
  host.style.perspectiveOrigin = "0% 50%";
  host.setAttribute("data-active", "true");
}

/**
 * Sliced 3D page-bend renderer (Workstream F3):
 * Clones & sanitizes front/back page DOM into N sibling strips inside a
 * `preserve-3d` sheet (or activates a pre-built cached leaf in O(1)),
 * updates `transform` / `opacity` with zero per-frame allocations, and
 * supports HIGH / MED / LOW quality tiers.
 */
export const TurningLeaf = forwardRef<TurningLeafHandle>(function TurningLeaf(
  _props,
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const activeLeafRef = useRef<BuiltLeaf | null>(null);
  const cacheMapRef = useRef<Map<string, BuiltLeaf>>(new Map());
  const mountEpochRef = useRef<number>(0);
  const cacheEpochRef = useRef<number>(0);
  const prebuildKeyEpochRef = useRef<Map<string, number>>(new Map());

  const sliceBufferRef = useRef<SliceTx[]>([]);
  const chordRef = useRef<ChordEndpoint>({ endX: 0, endZ: 0, liftZ: 0 });
  const metricsRef = useRef<TurningLeafFrameMetrics>({
    p: 0,
    dir: 1,
    edgeX: 0,
    shadowW: 0,
    shadowO: 0,
    creaseO: 0.3,
  });

  const destroyActive = () => {
    mountEpochRef.current += 1;
    const active = activeLeafRef.current;
    if (active) {
      active.sheetEl.remove();
      activeLeafRef.current = null;
    }
    const host = hostRef.current;
    if (host) {
      host.removeAttribute("data-active");
    }
  };

  const clearCachedLeaves = () => {
    cacheEpochRef.current += 1;
    prebuildKeyEpochRef.current.clear();
    const cacheMap = cacheMapRef.current;
    for (const cached of cacheMap.values()) {
      cached.sheetEl.remove();
    }
    cacheMap.clear();
  };

  useEffect(() => {
    return () => {
      destroyActive();
      clearCachedLeaves();
    };
  }, []);

  useImperativeHandle(ref, () => ({
    async mountClones(
      frontSource,
      backSource,
      pageW,
      pageH,
      density,
      options,
    ) {
      const host = hostRef.current;
      if (!host) return;

      destroyActive();
      const myEpoch = mountEpochRef.current;
      const quality = resolveQuality(options);

      await Promise.all([
        waitForDecodedImages(frontSource),
        waitForDecodedImages(backSource),
      ]);

      if (mountEpochRef.current !== myEpoch || !hostRef.current) return;

      ensureSliceBuffer(sliceBufferRef.current, quality.sliceCount);
      const built = buildLeafDom(
        frontSource,
        backSource,
        pageW,
        pageH,
        density,
        quality,
      );
      built.sheetEl.style.visibility = "hidden";
      configureHostForLeaf(hostRef.current, pageW, pageH);
      hostRef.current.appendChild(built.sheetEl);
      activeLeafRef.current = built;
    },

    async prebuildLeaf(
      cacheKey,
      frontSource,
      backSource,
      pageW,
      pageH,
      density,
      sliceCount,
      options,
    ) {
      const host = hostRef.current;
      if (!host) return;

      const myCacheEpoch = cacheEpochRef.current;
      const nextKeyEpoch =
        (prebuildKeyEpochRef.current.get(cacheKey) ?? 0) + 1;
      prebuildKeyEpochRef.current.set(cacheKey, nextKeyEpoch);

      const quality = resolveQuality({ ...options, sliceCount });

      await Promise.all([
        waitForDecodedImages(frontSource),
        waitForDecodedImages(backSource),
      ]);

      if (
        cacheEpochRef.current !== myCacheEpoch ||
        prebuildKeyEpochRef.current.get(cacheKey) !== nextKeyEpoch ||
        !hostRef.current
      ) {
        return;
      }

      const cacheMap = cacheMapRef.current;

      // Invalidate any cached leaves from a different page dimension
      for (const [key, entry] of cacheMap.entries()) {
        if (entry.pageW !== pageW || entry.pageH !== pageH) {
          entry.sheetEl.remove();
          cacheMap.delete(key);
        }
      }

      const existing = cacheMap.get(cacheKey);
      if (existing) {
        existing.sheetEl.remove();
        cacheMap.delete(cacheKey);
      }

      while (cacheMap.size >= MAX_CACHED_LEAVES) {
        const oldestKey = cacheMap.keys().next().value;
        if (oldestKey === undefined) break;
        const oldest = cacheMap.get(oldestKey);
        if (oldest) {
          oldest.sheetEl.remove();
        }
        cacheMap.delete(oldestKey);
      }

      ensureSliceBuffer(sliceBufferRef.current, quality.sliceCount);
      const built = buildLeafDom(
        frontSource,
        backSource,
        pageW,
        pageH,
        density,
        quality,
      );
      built.sheetEl.setAttribute("data-cached", "true");
      built.sheetEl.style.visibility = "hidden";
      built.sheetEl.style.contain = "layout paint style";
      built.sheetEl.style.pointerEvents = "none";

      hostRef.current.appendChild(built.sheetEl);
      cacheMap.set(cacheKey, built);
    },

    activateCachedLeaf(cacheKey) {
      const host = hostRef.current;
      if (!host) return false;
      const cacheMap = cacheMapRef.current;
      const cached = cacheMap.get(cacheKey);
      if (!cached) return false;

      cacheMap.delete(cacheKey);
      destroyActive();

      ensureSliceBuffer(sliceBufferRef.current, cached.sliceCount);
      cached.sheetEl.removeAttribute("data-cached");
      cached.sheetEl.style.contain = "";
      cached.sheetEl.style.pointerEvents = "none";
      configureHostForLeaf(host, cached.pageW, cached.pageH);
      activeLeafRef.current = cached;
      return true;
    },

    invalidateCache() {
      clearCachedLeaves();
    },

    applyFrame(p, dir, pageW, _pageH, density, cornerExtra, options) {
      const leaf = activeLeafRef.current;
      const metrics = metricsRef.current;

      if (leaf) {
        const n = leaf.sliceCount;
        const buf = sliceBufferRef.current;
        if (buf.length < n) {
          ensureSliceBuffer(buf, n);
        }

        const rigidLeaf = options?.rigidLeaf ?? leaf.rigidLeaf;
        const perSliceShade = options?.perSliceShade ?? leaf.perSliceShade;
        const specularEnabled =
          options?.specularEnabled ?? leaf.specularEnabled;
        const chord = chordRef.current;

        computeSliceTransformsInto(
          buf,
          chord,
          p,
          dir,
          pageW,
          n,
          density,
          cornerExtra,
          rigidLeaf,
        );
        if (leaf.sheetEl.style.visibility !== "visible") {
          leaf.sheetEl.style.visibility = "visible";
        }

        const sinPiP = Math.sin(Math.PI * clamp01(p));
        const sagDeg =
          (density === "hard" ? 0.5 : TURN.SAG_DEG) *
          (cornerExtra?.sagSign ?? 1) *
          sinPiP;
        const rotZ = (cornerExtra?.rotZDeg ?? 0) * sinPiP;
        leaf.sheetEl.style.transform = `rotateX(${sagDeg.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

        const nodes = leaf.nodes;
        for (let i = 0; i < n; i++) {
          const node = nodes[i];
          const tx = buf[i];
          node.sliceEl.style.transform = formatSliceMatrix3d(tx, 0);

          if (node.frontShadeEl && node.backShadeEl) {
            if (perSliceShade) {
              const darkOpacity = Math.max(0, 1 - tx.shade);
              node.frontShadeEl.style.opacity = darkOpacity.toFixed(3);
              node.backShadeEl.style.opacity = (darkOpacity * 0.85).toFixed(3);
            } else {
              node.frontShadeEl.style.opacity = "0";
              node.backShadeEl.style.opacity = "0";
            }
          }

          if (node.frontSpecEl) {
            node.frontSpecEl.style.opacity = specularEnabled
              ? tx.spec.toFixed(3)
              : "0";
          }
        }

        if (
          leaf.shadeLayerEl &&
          leaf.faceFrontShadeEl &&
          leaf.faceBackShadeEl
        ) {
          if (!perSliceShade) {
            const midTx = buf[n >> 1];
            const darkOpacity = Math.max(0, 1 - midTx.shade);
            leaf.faceFrontShadeEl.style.opacity = darkOpacity.toFixed(3);
            leaf.faceBackShadeEl.style.opacity = (darkOpacity * 0.85).toFixed(
              3,
            );

            const dx = chord.endX;
            const dz = Math.max(0, chord.endZ - chord.liftZ);
            const chordLen = Math.hypot(dx, dz);
            const chordDeg =
              dz === 0
                ? dx >= 0
                  ? 0
                  : -180
                : (-Math.atan2(dz, dx) * 180) / Math.PI;

            const scaleX = pageW > 0 ? chordLen / pageW : 1;
            leaf.shadeLayerEl.style.transform = `translate3d(0px, 0px, ${chord.liftZ.toFixed(2)}px) rotateY(${chordDeg.toFixed(2)}deg) scaleX(${scaleX.toFixed(4)})`;
          } else {
            leaf.faceFrontShadeEl.style.opacity = "0";
            leaf.faceBackShadeEl.style.opacity = "0";
          }
        }
      }

      const sh = castShadow(p, dir, pageW);
      metrics.p = p;
      metrics.dir = dir;
      metrics.edgeX = sh.edgeX;
      metrics.shadowW = sh.width;
      metrics.shadowO = sh.opacity;
      metrics.creaseO = creaseOpacity(p);
      return metrics;
    },

    destroy() {
      destroyActive();
    },
  }));

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="turning-leaf-root"
    />
  );
});

export default TurningLeaf;
