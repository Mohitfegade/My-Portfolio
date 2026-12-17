"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import {
  TURN,
  castShadow,
  creaseOpacity,
  sliceTransforms,
  type Dir,
} from "@/lib/book/turnMath";

export interface TurningLeafFrameMetrics {
  p: number;
  dir: Dir;
  edgeX: number;
  shadowW: number;
  shadowO: number;
  creaseO: number;
}

export interface TurningLeafHandle {
  mountClones: (
    frontSource: HTMLElement,
    backSource: HTMLElement,
    pageW: number,
    pageH: number,
    density: "soft" | "hard",
    options?: { sliceCount?: number; showOutlines?: boolean },
  ) => Promise<void>;
  applyFrame: (
    p: number,
    dir: Dir,
    pageW: number,
    pageH: number,
    density: "soft" | "hard",
    cornerExtra?: { rotZDeg?: number; extraBendDeg?: number; sagSign?: number },
  ) => TurningLeafFrameMetrics;
  destroy: () => void;
}

interface SliceNodes {
  sliceEl: HTMLDivElement;
  frontShadeEl: HTMLDivElement;
  backShadeEl: HTMLDivElement;
  frontSpecEl: HTMLDivElement;
}

function getPreferredSliceCount(explicitCount?: number): number {
  if (typeof explicitCount === "number" && explicitCount > 0) {
    return Math.round(explicitCount);
  }
  if (typeof navigator === "undefined") return TURN.SLICES;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 4 || mem <= 4) {
    return TURN.SLICES_LOW;
  }
  return TURN.SLICES;
}

function prepareSanitizedClone(
  source: HTMLElement,
  pageW: number,
  pageH: number,
  isBackFace: boolean,
): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  for (const el of clone.querySelectorAll("[id]")) {
    el.removeAttribute("id");
  }
  // Remove heavy SVG turbulence filters & paper-grain nodes from per-slice clones
  for (const filterEl of clone.querySelectorAll("filter")) {
    filterEl.remove();
  }
  for (const filtered of clone.querySelectorAll("[filter]")) {
    filtered.removeAttribute("filter");
  }
  clone.setAttribute("data-turning-clone", "1");
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("inert", "");
  clone.setAttribute("tabindex", "-1");
  clone.style.position = "absolute";
  clone.style.top = "0";
  clone.style.left = "0";
  clone.style.width = `${pageW}px`;
  clone.style.height = `${pageH}px`;
  clone.style.margin = "0";
  clone.style.visibility = "visible";
  clone.style.opacity = "1";
  clone.style.pointerEvents = "none";
  clone.style.overflow = "hidden";
  // Enforce exact outer 30px / spine 2px corner radii inside the slice window
  clone.style.borderRadius = isBackFace
    ? `${TURN.CORNER_R}px 2px 2px ${TURN.CORNER_R}px`
    : `2px ${TURN.CORNER_R}px ${TURN.CORNER_R}px 2px`;
  return clone;
}

async function waitForDecodedImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll("img")).filter(
    (img) => !img.complete || img.naturalWidth === 0,
  );
  if (imgs.length === 0) return;

  const decodePromises = imgs.map((img) => {
    if (typeof img.decode === "function") {
      return img.decode().catch(() => {});
    }
    return Promise.resolve();
  });

  await Promise.race([
    Promise.all(decodePromises),
    new Promise<void>((resolve) => setTimeout(resolve, 120)),
  ]);
}

/**
 * Sliced 3D page-bend renderer (Workstream E2):
 * Clones front & back page DOM once at turn/drag start into N sibling strips inside
 * a `preserve-3d` parent, updates `transform`/`opacity` strictly via DOM refs per frame,
 * and destroys all clones when the turn finishes or cancels.
 */
export const TurningLeaf = forwardRef<TurningLeafHandle>(function TurningLeaf(
  _props,
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const slicesRef = useRef<SliceNodes[]>([]);
  const activeCountRef = useRef<number>(0);
  const mountEpochRef = useRef<number>(0);

  const destroyClones = () => {
    mountEpochRef.current += 1;
    const sheet = sheetRef.current;
    const host = hostRef.current;
    if (sheet) {
      sheet.innerHTML = "";
      sheet.style.transform = "";
      sheet.style.willChange = "auto";
    }
    if (host) {
      host.style.willChange = "auto";
    }
    slicesRef.current = [];
    activeCountRef.current = 0;
  };

  useEffect(() => {
    return () => {
      destroyClones();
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
      const sheet = sheetRef.current;
      const host = hostRef.current;
      if (!host || !sheet) return;

      destroyClones();
      const myEpoch = mountEpochRef.current;

      const n = getPreferredSliceCount(options?.sliceCount);
      const sliceW = pageW / n;
      const showOutlines = Boolean(options?.showOutlines);

      host.style.width = `${pageW}px`;
      host.style.height = `${pageH}px`;
      host.style.perspective = `${Math.round(TURN.PERSPECTIVE_W * pageW)}px`;
      host.style.perspectiveOrigin = "0% 50%";
      host.style.willChange = "transform";

      sheet.style.width = `${pageW}px`;
      sheet.style.height = `${pageH}px`;
      sheet.style.transformStyle = "preserve-3d";
      sheet.style.transformOrigin = "0% 50%";
      sheet.style.willChange = "transform";

      // Ensure images on source faces are decoded (at most 120ms wait) before first animated frame
      await Promise.all([
        waitForDecodedImages(frontSource),
        waitForDecodedImages(backSource),
      ]);

      if (mountEpochRef.current !== myEpoch || !sheetRef.current) return;
      sheet.innerHTML = "";

      // Build pristine master clones once, then shallow-or-deep clone per strip
      const masterFront = prepareSanitizedClone(frontSource, pageW, pageH, false);
      const masterBack = prepareSanitizedClone(backSource, pageW, pageH, true);

      const frag = document.createDocumentFragment();
      const nodes: SliceNodes[] = [];

      for (let i = 0; i < n; i++) {
        const isLast = i === n - 1;
        const seamPad = isLast ? 0 : 0.75; // avoid 0.5px raster seams between 3D strips
        const windowW = sliceW + seamPad;

        const sliceEl = document.createElement("div");
        sliceEl.style.position = "absolute";
        sliceEl.style.left = "0";
        sliceEl.style.top = "0";
        sliceEl.style.width = `${windowW}px`;
        sliceEl.style.height = `${pageH}px`;
        sliceEl.style.transformOrigin = "0% 50%";
        sliceEl.style.transformStyle = "preserve-3d";
        sliceEl.style.pointerEvents = "none";
        sliceEl.style.willChange = "transform";
        if (showOutlines) {
          sliceEl.style.outline = "1px solid rgba(255, 106, 19, 0.55)";
        }

        // Front strip: shows front columns [i*w, (i+1)*w]
        const frontFace = document.createElement("div");
        frontFace.style.position = "absolute";
        frontFace.style.inset = "0";
        frontFace.style.overflow = "hidden";
        frontFace.style.contain = "strict";
        frontFace.style.backfaceVisibility = "hidden";
        frontFace.style.webkitBackfaceVisibility = "hidden";
        frontFace.style.transform = "rotateY(0deg) translateZ(0.25px)";

        const frontShift = document.createElement("div");
        frontShift.style.position = "absolute";
        frontShift.style.top = "0";
        frontShift.style.left = `${-i * sliceW}px`;
        frontShift.style.width = `${pageW}px`;
        frontShift.style.height = `${pageH}px`;
        frontShift.appendChild(
          i === n - 1 ? masterFront : (masterFront.cloneNode(true) as HTMLElement),
        );

        const frontShadeEl = document.createElement("div");
        frontShadeEl.style.position = "absolute";
        frontShadeEl.style.inset = "0";
        frontShadeEl.style.backgroundColor = "#000000";
        frontShadeEl.style.opacity = "0";
        frontShadeEl.style.pointerEvents = "none";

        const frontSpecEl = document.createElement("div");
        frontSpecEl.style.position = "absolute";
        frontSpecEl.style.inset = "0";
        frontSpecEl.style.background =
          "linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,1) 50%, rgba(255,255,255,0.85) 100%)";
        frontSpecEl.style.opacity = "0";
        frontSpecEl.style.pointerEvents = "none";

        frontFace.appendChild(frontShift);
        frontFace.appendChild(frontShadeEl);
        frontFace.appendChild(frontSpecEl);

        // Back strip: shows back columns [W - (i+1)*w, W - i*w], pre-rotated 180deg
        const backFace = document.createElement("div");
        backFace.style.position = "absolute";
        backFace.style.inset = "0";
        backFace.style.overflow = "hidden";
        backFace.style.contain = "strict";
        backFace.style.backfaceVisibility = "hidden";
        backFace.style.webkitBackfaceVisibility = "hidden";
        backFace.style.transform = "rotateY(180deg) translateZ(0.25px)";

        const backOffsetLeft = pageW - (i + 1) * sliceW;
        const backShift = document.createElement("div");
        backShift.style.position = "absolute";
        backShift.style.top = "0";
        backShift.style.left = `${-backOffsetLeft}px`;
        backShift.style.width = `${pageW}px`;
        backShift.style.height = `${pageH}px`;
        backShift.appendChild(
          i === n - 1 ? masterBack : (masterBack.cloneNode(true) as HTMLElement),
        );

        const backShadeEl = document.createElement("div");
        backShadeEl.style.position = "absolute";
        backShadeEl.style.inset = "0";
        backShadeEl.style.backgroundColor = "#000000";
        backShadeEl.style.opacity = "0";
        backShadeEl.style.pointerEvents = "none";

        backFace.appendChild(backShift);
        backFace.appendChild(backShadeEl);

        // Subtle spine board thickness rim on hard cover leaves (8px edge)
        if (density === "hard" && isLast) {
          const rim = document.createElement("div");
          rim.style.position = "absolute";
          rim.style.top = "2%";
          rim.style.bottom = "2%";
          rim.style.right = "0";
          rim.style.width = "8px";
          rim.style.backgroundColor = "#162040";
          rim.style.transform = "rotateY(90deg) translateX(4px)";
          sliceEl.appendChild(rim);
        }

        sliceEl.appendChild(frontFace);
        sliceEl.appendChild(backFace);
        frag.appendChild(sliceEl);

        nodes.push({
          sliceEl,
          frontShadeEl,
          backShadeEl,
          frontSpecEl,
        });
      }

      sheet.appendChild(frag);
      slicesRef.current = nodes;
      activeCountRef.current = n;
    },

    applyFrame(p, dir, pageW, _pageH, density, cornerExtra) {
      const sheet = sheetRef.current;
      const nodes = slicesRef.current;
      const n = activeCountRef.current;

      const txs = sliceTransforms(
        p,
        dir,
        pageW,
        Math.max(1, n || TURN.SLICES),
        density,
        cornerExtra,
      );

      if (sheet) {
        const sinPiP = Math.sin(Math.PI * p);
        const sagDeg =
          (density === "hard" ? 0.5 : TURN.SAG_DEG) *
          (cornerExtra?.sagSign ?? 1) *
          sinPiP;
        const rotZ = (cornerExtra?.rotZDeg ?? 0) * sinPiP;
        sheet.style.transform = `rotateX(${sagDeg.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
      }

      for (let i = 0; i < nodes.length && i < txs.length; i++) {
        const node = nodes[i];
        const tx = txs[i];
        node.sliceEl.style.transform = `translate3d(${tx.x.toFixed(2)}px, 0px, ${tx.z.toFixed(2)}px) rotateY(${tx.rotYDeg.toFixed(2)}deg)`;

        const darkOpacity = Math.max(0, 1 - tx.shade);
        node.frontShadeEl.style.opacity = darkOpacity.toFixed(3);
        node.backShadeEl.style.opacity = (darkOpacity * 0.85).toFixed(3);
        node.frontSpecEl.style.opacity = tx.spec.toFixed(3);
      }

      const sh = castShadow(p, dir, pageW);
      return {
        p,
        dir,
        edgeX: sh.edgeX,
        shadowW: sh.width,
        shadowO: sh.opacity,
        creaseO: creaseOpacity(p),
      };
    },

    destroy() {
      destroyClones();
    },
  }));

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-1/2 z-[28] overflow-visible"
    >
      <div
        ref={sheetRef}
        className="relative h-full w-full overflow-visible"
      />
    </div>
  );
});

export default TurningLeaf;
