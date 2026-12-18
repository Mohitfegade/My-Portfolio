"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { detectHeroShaderCapabilities } from "@/lib/hero-shader/capabilities";
import {
  createHeroForegroundDriver,
  type ForegroundKind,
  type ForegroundTexturePayload,
} from "@/lib/hero-shader/foregroundDriver";

export const HERO_TEXT_SHADER_PAD_PX = 28;

export interface HeroForegroundCanvasProps {
  kind: ForegroundKind;
  /** Required when kind === "portrait". */
  imgRef?: RefObject<HTMLImageElement | null>;
  /** Required when kind === "headline". */
  headlineRef?: RefObject<HTMLHeadingElement | null>;
  line1Ref?: RefObject<HTMLSpanElement | null>;
  line2Ref?: RefObject<HTMLSpanElement | null>;
  line1Text?: string;
  line2Text?: string;
  /** Set true once initial entrance animation has settled so there is no snap/jump. */
  active?: boolean;
  className?: string;
  style?: CSSProperties;
  onReadyChange?: (ready: boolean) => void;
}

function drawHeadlineToCanvas(
  offscreen: HTMLCanvasElement,
  canvasEl: HTMLCanvasElement,
  h1El: HTMLHeadingElement,
  line1El: HTMLSpanElement,
  line2El: HTMLSpanElement,
  line1Text: string,
  line2Text: string,
  cssW: number,
  cssH: number,
  dpr: number
): ForegroundTexturePayload | null {
  if (cssW <= 0 || cssH <= 0) return null;

  const targetW = Math.max(1, Math.round(cssW * dpr));
  const targetH = Math.max(1, Math.round(cssH * dpr));
  if (offscreen.width !== targetW || offscreen.height !== targetH) {
    offscreen.width = targetW;
    offscreen.height = targetH;
  }

  const ctx = offscreen.getContext("2d");
  if (!ctx) return null;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.scale(dpr, dpr);

  const cRect = canvasEl.getBoundingClientRect();
  const hRect = h1El.getBoundingClientRect();
  if (cRect.width <= 0 || hRect.width <= 0) return null;

  const renderLine = (el: HTMLSpanElement, text: string) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;

    const cs = window.getComputedStyle(el);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    const ctxWithSpacing = ctx as CanvasRenderingContext2D & {
      letterSpacing?: string;
    };
    if ("letterSpacing" in ctxWithSpacing) {
      ctxWithSpacing.letterSpacing =
        cs.letterSpacing && cs.letterSpacing !== "normal" ? cs.letterSpacing : "0px";
    }

    const metrics = ctx.measureText(text);
    const ascent = metrics.actualBoundingBoxAscent || parseFloat(cs.fontSize) * 0.72;
    const descent = metrics.actualBoundingBoxDescent || 0;
    const centerX = r.left - cRect.left + r.width / 2;
    const centerY = r.top - cRect.top + r.height / 2;
    const baselineY = centerY + (ascent - descent) / 2;

    ctx.fillText(text, centerX, baselineY);
  };

  renderLine(line1El, line1Text);
  renderLine(line2El, line2Text);

  return {
    source: offscreen,
    rect: [0, 0, 1, 1],
  };
}

/**
 * Dynamically loaded (SSR: false) WebGL shader canvas that seamlessly replaces
 * either the Hero display headline ("BUILD YOUR / LEGACY") or the Hero portrait image
 * once initial entrance and assets settle, preserving LCP and accessibility.
 */
export function HeroForegroundCanvas({
  kind,
  imgRef,
  headlineRef,
  line1Ref,
  line2Ref,
  line1Text = "",
  line2Text = "",
  active = true,
  className = "",
  style,
  onReadyChange,
}: HeroForegroundCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const check = () => {
      if (cancelled) return;
      const caps = detectHeroShaderCapabilities();
      if (caps.allowed) setAllowed(true);
    };

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(check, { timeout: 900 });
    } else {
      timerId = window.setTimeout(check, 80);
    }

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setAllowed(false);
        setReady(false);
        onReadyChange?.(false);
      }
    };
    mq?.addEventListener?.("change", onMotionChange);

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
      mq?.removeEventListener?.("change", onMotionChange);
    };
  }, [active, onReadyChange]);

  useEffect(() => {
    if (!allowed || !active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const heroEl =
      (canvas.closest("#home") as HTMLElement | null) ??
      document.getElementById("home");
    if (!heroEl) return;

    let cancelled = false;
    const caps = detectHeroShaderCapabilities();

    if (kind === "headline" && !offscreenRef.current) {
      offscreenRef.current = document.createElement("canvas");
    }

    const driver = createHeroForegroundDriver({
      heroEl,
      canvas,
      kind,
      initialQuality: caps.initialQuality,
      resolveTexture: (cssW, cssH, dpr) => {
        if (kind === "portrait") {
          const img = imgRef?.current;
          if (!img || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
            return null;
          }
          const scale = Math.min(cssW / img.naturalWidth, cssH / img.naturalHeight);
          const drawW = img.naturalWidth * scale;
          const drawH = img.naturalHeight * scale;
          const drawX = (cssW - drawW) * 0.5;
          // DOM portrait uses object-contain + object-bottom -> bottom aligns at WebGL y = 0
          return {
            source: img,
            rect: [drawX / cssW, 0, drawW / cssW, drawH / cssH],
          };
        }

        const h1El = headlineRef?.current;
        const l1 = line1Ref?.current;
        const l2 = line2Ref?.current;
        const off = offscreenRef.current;
        if (!h1El || !l1 || !l2 || !off) return null;

        return drawHeadlineToCanvas(
          off,
          canvas,
          h1El,
          l1,
          l2,
          line1Text,
          line2Text,
          cssW,
          cssH,
          dpr
        );
      },
      onFirstFrame: () => {
        if (cancelled) return;
        setReady(true);
        onReadyChange?.(true);
      },
      onUnavailable: () => {
        if (cancelled) return;
        setReady(false);
        onReadyChange?.(false);
      },
    });

    let cleanupAssetListener: (() => void) | null = null;
    if (kind === "portrait") {
      const img = imgRef?.current;
      if (img && !img.complete) {
        const handleLoad = () => driver.refreshTexture();
        img.addEventListener("load", handleLoad, { once: true });
        cleanupAssetListener = () => img.removeEventListener("load", handleLoad);
      }
    } else if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) driver.refreshTexture();
      });
    }

    return () => {
      cancelled = true;
      cleanupAssetListener?.();
      driver.dispose();
      onReadyChange?.(false);
    };
  }, [
    active,
    allowed,
    headlineRef,
    imgRef,
    kind,
    line1Ref,
    line1Text,
    line2Ref,
    line2Text,
    onReadyChange,
  ]);

  if (!allowed || !active) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      data-hero-foreground-shader={kind}
      aria-hidden="true"
      tabIndex={-1}
      style={style}
      className={`pointer-events-none transition-opacity duration-300 ${
        ready ? "opacity-100" : "opacity-0"
      } ${className}`}
    />
  );
}

export default HeroForegroundCanvas;
