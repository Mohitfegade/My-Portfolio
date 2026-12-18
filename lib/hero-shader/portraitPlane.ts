export interface PortraitMotionInspection {
  animatedByJs: boolean;
  reason: string | null;
}

export interface NormalizedPortraitRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PortraitPlaneMeasurement {
  img: HTMLImageElement;
  rect: NormalizedPortraitRect;
}

export interface ScrollTriggerRefreshTarget {
  addEventListener: (event: "refresh", callback: () => void) => void;
  removeEventListener: (event: "refresh", callback: () => void) => void;
}

export interface BindPortraitRefreshOptions {
  /**
   * Optional callback to provide the WebGL canvas DOMRect when measuring
   * relative to the canvas rather than `heroEl`.
   */
  measureCanvasRect?: () => DOMRect | undefined;
}

const PORTRAIT_ROOT_SELECTOR = '[data-cursor="view"]';
const PORTRAIT_IMG_SELECTOR = '[data-cursor="view"] img';
const SKIP_LOG_MESSAGE =
  "[hero-shader] portrait mode skipped: HeroPortrait uses JS mouse parallax/rotate + particles; keeping background mode.";

let hasLoggedPortraitSkip = false;
const previousOpacityByImg = new WeakMap<HTMLImageElement, string>();

function collectPortraitElements(
  portraitRoot: HTMLElement | null,
  portraitImg: HTMLImageElement | null
): HTMLElement[] {
  const elements = new Set<HTMLElement>();

  if (portraitImg) {
    let current: HTMLElement | null = portraitImg;
    while (current) {
      elements.add(current);
      if (current === portraitRoot) break;
      current = current.parentElement;
    }
  }

  if (portraitRoot) {
    elements.add(portraitRoot);
    const descendants = portraitRoot.querySelectorAll<HTMLElement>("*");
    for (const el of descendants) {
      elements.add(el);
    }
  }

  return Array.from(elements);
}

function hasWillChangeTransform(el: HTMLElement): boolean {
  if (el.classList.contains("will-change-transform")) return true;
  if (el.style.willChange && el.style.willChange.includes("transform")) {
    return true;
  }
  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    const computedWillChange = window.getComputedStyle(el).willChange;
    if (computedWillChange && computedWillChange.includes("transform")) {
      return true;
    }
  }
  return false;
}

function hasFramerMotionWrapper(el: HTMLElement): boolean {
  if (
    el.hasAttribute("data-framer-appear-id") ||
    el.hasAttribute("data-projection-id")
  ) {
    return true;
  }
  if (el.style.transformStyle === "preserve-3d") return true;
  if (el.style.transformOrigin === "bottom center") return true;
  if (el.style.transform && el.style.transform !== "") return true;
  return false;
}

function hasPortraitParticlesOverlay(heroEl: HTMLElement): boolean {
  const canvases = heroEl.querySelectorAll("canvas");
  for (const canvas of canvases) {
    if (
      canvas.hasAttribute("data-hero-shader") ||
      canvas.hasAttribute("data-hero-shader-canvas") ||
      canvas.closest("[data-hero-shader], .z-bg")
    ) {
      continue;
    }

    if (
      canvas.closest(
        '[data-portrait-particles], .z-\\[25\\], .aspect-\\[4\\/5\\]'
      )
    ) {
      return true;
    }

    const parent = canvas.parentElement;
    if (
      canvas.getAttribute("aria-hidden") === "true" &&
      parent &&
      parent !== heroEl &&
      parent.classList.contains("pointer-events-none") &&
      !parent.classList.contains("z-bg")
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Inspects the hero DOM to determine whether the portrait is already driven by
 * JS transforms (`HeroPortrait` Framer Motion parallax/rotate/idleFloat) or
 * overlaid by the `PortraitParticles` canvas.
 */
export function inspectPortraitMotion(
  heroEl: HTMLElement
): PortraitMotionInspection {
  if (typeof window === "undefined" || !heroEl) {
    return { animatedByJs: false, reason: null };
  }

  const portraitImg = heroEl.querySelector<HTMLImageElement>(PORTRAIT_IMG_SELECTOR);
  const portraitRoot =
    portraitImg?.closest<HTMLElement>(PORTRAIT_ROOT_SELECTOR) ??
    heroEl.querySelector<HTMLElement>(PORTRAIT_ROOT_SELECTOR);

  if (!portraitImg && !portraitRoot) {
    return { animatedByJs: false, reason: null };
  }

  const inspectedElements = collectPortraitElements(portraitRoot, portraitImg);
  const reasons: string[] = [];

  if (inspectedElements.some(hasWillChangeTransform)) {
    reasons.push("will-change: transform");
  }
  if (inspectedElements.some(hasFramerMotionWrapper)) {
    reasons.push("Framer Motion transform wrapper");
  }
  if (hasPortraitParticlesOverlay(heroEl)) {
    reasons.push("PortraitParticles canvas overlay");
  }

  if (reasons.length === 0) {
    return { animatedByJs: false, reason: null };
  }

  if (!hasLoggedPortraitSkip && process.env.NODE_ENV !== "production") {
    hasLoggedPortraitSkip = true;
    console.info(SKIP_LOG_MESSAGE);
  }

  return {
    animatedByJs: true,
    reason: reasons.join(" + "),
  };
}

/**
 * Measures the DOM portrait `<img>` rect relative to `canvasRect` (or `heroEl`)
 * in normalized `0..1` coordinates `{ x, y, w, h }`.
 * Intended ONLY for resize / ScrollTrigger refresh callbacks — never per-frame ticks.
 */
export function measurePortraitPlane(
  heroEl: HTMLElement,
  canvasRect?: DOMRect
): PortraitPlaneMeasurement | null {
  if (typeof window === "undefined" || !heroEl) {
    return null;
  }

  const img = heroEl.querySelector<HTMLImageElement>(PORTRAIT_IMG_SELECTOR);
  if (!img) {
    return null;
  }

  const baseRect = canvasRect ?? heroEl.getBoundingClientRect();
  if (!baseRect || baseRect.width <= 0 || baseRect.height <= 0) {
    return null;
  }

  const imgRect = img.getBoundingClientRect();
  if (!imgRect || imgRect.width <= 0 || imgRect.height <= 0) {
    return null;
  }

  const x = (imgRect.left - baseRect.left) / baseRect.width;
  const y = (imgRect.top - baseRect.top) / baseRect.height;
  const w = imgRect.width / baseRect.width;
  const h = imgRect.height / baseRect.height;

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(w) ||
    !Number.isFinite(h)
  ) {
    return null;
  }

  return {
    img,
    rect: { x, y, w, h },
  };
}

/**
 * Visually hides or restores the DOM portrait `<img>` using `opacity: 0` ONLY,
 * keeping it mounted in the accessibility tree and preserving no-JS fallback.
 */
export function setDomPortraitHidden(
  img: HTMLImageElement | null,
  hidden: boolean
): void {
  if (!img) return;

  if (hidden) {
    if (!previousOpacityByImg.has(img)) {
      previousOpacityByImg.set(img, img.style.opacity);
    }
    img.style.opacity = "0";
    return;
  }

  if (previousOpacityByImg.has(img)) {
    img.style.opacity = previousOpacityByImg.get(img) ?? "";
    previousOpacityByImg.delete(img);
    return;
  }

  if (img.style.opacity === "0") {
    img.style.opacity = "";
  }
}

/**
 * Binds portrait rect measurement to window resize, ResizeObserver, and
 * `ScrollTrigger.addEventListener("refresh", ...)` — never inside the render tick.
 * Returns an idempotent unsubscribe callback.
 */
export function bindPortraitRefresh(
  heroEl: HTMLElement,
  ScrollTrigger: ScrollTriggerRefreshTarget | null | undefined,
  onRect: (measurement: PortraitPlaneMeasurement | null) => void,
  options?: BindPortraitRefreshOptions
): () => void {
  if (typeof window === "undefined" || !heroEl) {
    return () => {};
  }

  let disposed = false;

  const handleRefresh = () => {
    if (disposed) return;
    const canvasRect = options?.measureCanvasRect?.();
    onRect(measurePortraitPlane(heroEl, canvasRect));
  };

  window.addEventListener("resize", handleRefresh, { passive: true });

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          handleRefresh();
        })
      : null;

  if (resizeObserver) {
    resizeObserver.observe(heroEl);
    const portraitImg = heroEl.querySelector<HTMLImageElement>(
      PORTRAIT_IMG_SELECTOR
    );
    if (portraitImg) {
      resizeObserver.observe(portraitImg);
    }
  }

  ScrollTrigger?.addEventListener("refresh", handleRefresh);

  return () => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener("resize", handleRefresh);
    resizeObserver?.disconnect();
    ScrollTrigger?.removeEventListener("refresh", handleRefresh);
  };
}
