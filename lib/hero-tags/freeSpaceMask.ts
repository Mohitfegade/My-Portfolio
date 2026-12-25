import {
  MASK_ALPHA_THRESHOLD,
  MASK_MAX_H,
  MASK_MAX_W,
  PRELOADER_DONE_EVENT_NAME,
} from "@/lib/hero-tags/config";
import type {
  FreeSpaceMask,
  FreeSpaceMaskOptions,
} from "@/lib/hero-tags/types";

function isScreenReaderOnly(el: Element): boolean {
  return el.classList.contains("sr-only");
}

function isHiddenOrExcluded(
  el: Element,
  extraSelectors: readonly string[],
): boolean {
  if (el.closest("[data-hero-free='true']")) return true;
  if (el.closest("[data-hero-tags-canvas='true']")) return true;
  if (el.closest("[data-hero-shader='true']")) return true;
  if (el.closest("[aria-hidden='true']")) return true;
  if (el.closest(".sr-only")) return true;
  for (const sel of extraSelectors) {
    if (el.closest(sel)) return true;
  }
  return false;
}

/**
 * Separable horizontal + vertical dilation on a binary 0/1 mask buffer.
 */
function dilateMask(
  src: Uint8Array<ArrayBuffer>,
  w: number,
  h: number,
  rx: number,
  ry: number,
): Uint8Array<ArrayBuffer> {
  if (rx <= 0 && ry <= 0) return src;
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    let count = 0;
    for (let x = 0; x <= Math.min(w - 1, rx); x += 1) {
      count += src[row + x];
    }
    for (let x = 0; x < w; x += 1) {
      tmp[row + x] = count > 0 ? 1 : 0;
      const removeX = x - rx;
      const addX = x + rx + 1;
      if (removeX >= 0) count -= src[row + removeX];
      if (addX < w) count += src[row + addX];
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x += 1) {
    let count = 0;
    for (let y = 0; y <= Math.min(h - 1, ry); y += 1) {
      count += tmp[y * w + x];
    }
    for (let y = 0; y < h; y += 1) {
      out[y * w + x] = count > 0 ? 1 : 0;
      const removeY = y - ry;
      const addY = y + ry + 1;
      if (removeY >= 0) count -= tmp[removeY * w + x];
      if (addY < h) count += tmp[addY * w + x];
    }
  }

  return out;
}

export function createFreeSpaceMask(
  hero: HTMLElement,
  opts: FreeSpaceMaskOptions,
): FreeSpaceMask {
  const extraSelectors = opts.excludeSelectors ?? [];
  let heroW = 1;
  let heroH = 1;
  let maskW = 1;
  let maskH = 1;
  let grid = new Uint8Array(1);
  let scaleX = 1;
  let scaleY = 1;
  let portraitCanvas: HTMLCanvasElement | null = null;
  let portraitCtx: CanvasRenderingContext2D | null = null;
  let debugCvs: HTMLCanvasElement | null = null;

  const markRect = (
    target: Uint8Array,
    heroRect: DOMRect,
    rect: DOMRect,
  ) => {
    if (rect.width <= 0 || rect.height <= 0) return;
    const x0 = Math.max(0, Math.floor((rect.left - heroRect.left) * scaleX));
    const y0 = Math.max(0, Math.floor((rect.top - heroRect.top) * scaleY));
    const x1 = Math.min(maskW - 1, Math.ceil((rect.right - heroRect.left) * scaleX));
    const y1 = Math.min(maskH - 1, Math.ceil((rect.bottom - heroRect.top) * scaleY));
    for (let y = y0; y <= y1; y += 1) {
      const row = y * maskW;
      for (let x = x0; x <= x1; x += 1) {
        target[row + x] = 1;
      }
    }
  };

  const markPortraitAlpha = (
    target: Uint8Array,
    heroRect: DOMRect,
    img: HTMLImageElement,
    rect: DOMRect,
  ): boolean => {
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
      return false;
    }
    try {
      if (!portraitCanvas) {
        portraitCanvas = document.createElement("canvas");
        portraitCtx = portraitCanvas.getContext("2d", {
          willReadFrequently: true,
        });
      }
      if (!portraitCtx) return false;

      if (portraitCanvas.width !== maskW || portraitCanvas.height !== maskH) {
        portraitCanvas.width = maskW;
        portraitCanvas.height = maskH;
      } else {
        portraitCtx.clearRect(0, 0, maskW, maskH);
      }

      const dx = (rect.left - heroRect.left) * scaleX;
      const dy = (rect.top - heroRect.top) * scaleY;
      const dw = rect.width * scaleX;
      const dh = rect.height * scaleY;
      portraitCtx.drawImage(img, dx, dy, dw, dh);

      const data = portraitCtx.getImageData(0, 0, maskW, maskH).data;
      for (let i = 0; i < maskW * maskH; i += 1) {
        if (data[i * 4 + 3] > MASK_ALPHA_THRESHOLD) {
          target[i] = 1;
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const rebuild = () => {
    const heroRect = hero.getBoundingClientRect();
    heroW = Math.max(1, heroRect.width);
    heroH = Math.max(1, heroRect.height);

    const rawW = Math.max(1, Math.round(heroW * opts.scale));
    const rawH = Math.max(1, Math.round(heroH * opts.scale));
    const capFactor = Math.min(1, MASK_MAX_W / rawW, MASK_MAX_H / rawH);

    maskW = Math.max(1, Math.round(rawW * capFactor));
    maskH = Math.max(1, Math.round(rawH * capFactor));
    scaleX = maskW / heroW;
    scaleY = maskH / heroH;

    const raw = new Uint8Array(maskW * maskH);

    // (a) Text nodes via TreeWalker + Range.getClientRects()
    const walker = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const text = node.nodeValue?.trim();
        if (!text) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (isScreenReaderOnly(parent)) return NodeFilter.FILTER_REJECT;
        if (isHiddenOrExcluded(parent, extraSelectors)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const range = document.createRange();
    let current = walker.nextNode();
    while (current) {
      range.selectNodeContents(current);
      const rects = range.getClientRects();
      for (let i = 0; i < rects.length; i += 1) {
        markRect(raw, heroRect, rects[i]);
      }
      current = walker.nextNode();
    }

    // Explicit solid markers
    const solids = hero.querySelectorAll("[data-hero-solid='true']");
    solids.forEach((el) => {
      markRect(raw, heroRect, el.getBoundingClientRect());
    });

    // (b) Media elements (portrait uses alpha silhouette; others use bounding box)
    const media = hero.querySelectorAll("img, picture, svg, video, canvas");
    media.forEach((el) => {
      if (isHiddenOrExcluded(el, extraSelectors)) return;
      const rect = el.getBoundingClientRect();
      if (el instanceof HTMLImageElement) {
        const usedAlpha = markPortraitAlpha(raw, heroRect, el, rect);
        if (!usedAlpha) {
          markRect(raw, heroRect, rect);
        }
        return;
      }
      if (el.tagName === "PICTURE") {
        // Handled by its inner <img>
        return;
      }
      markRect(raw, heroRect, rect);
    });

    // (c) Floating navbar rect
    const navEl = document.querySelector("header nav, header");
    if (navEl) {
      markRect(raw, heroRect, navEl.getBoundingClientRect());
    }

    // (d) Interactive elements inside hero
    const interactives = hero.querySelectorAll(
      "a, button, input, [role='button']",
    );
    interactives.forEach((el) => {
      if (isHiddenOrExcluded(el, extraSelectors)) return;
      markRect(raw, heroRect, el.getBoundingClientRect());
    });

    // Dilate by margin in mask coordinates
    const marginRx = Math.max(0, Math.round(opts.margin * scaleX));
    const marginRy = Math.max(0, Math.round(opts.margin * scaleY));
    grid = dilateMask(raw, maskW, maskH, marginRx, marginRy);
  };

  const isFree = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= heroW || y >= heroH) return false;
    const gx = Math.floor(x * scaleX);
    const gy = Math.floor(y * scaleY);
    if (gx < 0 || gy < 0 || gx >= maskW || gy >= maskH) return false;
    return grid[gy * maskW + gx] === 0;
  };

  const debugCanvas = (): HTMLCanvasElement => {
    if (!debugCvs) {
      debugCvs = document.createElement("canvas");
    }
    debugCvs.width = maskW;
    debugCvs.height = maskH;
    const ctx = debugCvs.getContext("2d");
    if (ctx) {
      const img = ctx.createImageData(maskW, maskH);
      for (let i = 0; i < maskW * maskH; i += 1) {
        const solid = grid[i] === 1;
        const p = i * 4;
        img.data[p] = solid ? 230 : 35;
        img.data[p + 1] = solid ? 55 : 195;
        img.data[p + 2] = solid ? 55 : 95;
        img.data[p + 3] = solid ? 130 : 85;
      }
      ctx.putImageData(img, 0, 0);
    }
    return debugCvs;
  };

  const handlePreloaderDone = () => {
    rebuild();
  };

  window.addEventListener(PRELOADER_DONE_EVENT_NAME, handlePreloaderDone);

  return {
    isFree,
    rebuild,
    debugCanvas,
    dispose() {
      window.removeEventListener(PRELOADER_DONE_EVENT_NAME, handlePreloaderDone);
      portraitCanvas = null;
      portraitCtx = null;
      debugCvs = null;
    },
  };
}
