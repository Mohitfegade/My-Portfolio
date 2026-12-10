"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

export interface UseFitTextOptions {
  min?: number;
  max?: number;
}

export const FIT_TEXT_DEFAULT_MIN = 28;
export const FIT_TEXT_DEFAULT_MAX = 280;
export const FIT_TEXT_SSR_FALLBACK_SIZE = "min(17.5vw, 244px)";
export const FIT_TEXT_SSR_LINE_HEIGHT = 1;

function roundHalfPx(value: number): number {
  return Math.floor(value * 2) / 2;
}

function clampFontSize(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function useFitText<
  TContainer extends HTMLElement = HTMLElement,
  TText extends HTMLElement = HTMLElement,
>(
  containerRef: RefObject<TContainer | null>,
  textRef: RefObject<TText | null>,
  options: UseFitTextOptions = {},
): number | null {
  const min = options.min ?? FIT_TEXT_DEFAULT_MIN;
  const max = options.max ?? FIT_TEXT_DEFAULT_MAX;

  const [fontSize, setFontSize] = useState<number | null>(null);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const containerStyles = window.getComputedStyle(container);
    const padX =
      parseFloat(containerStyles.paddingLeft || "0") +
      parseFloat(containerStyles.paddingRight || "0");
    const availableWidth = container.clientWidth - padX;
    if (availableWidth <= 0) return;

    const currentFontSize = parseFloat(window.getComputedStyle(text).fontSize);
    const textWidth = text.getBoundingClientRect().width;
    if (!Number.isFinite(currentFontSize) || currentFontSize <= 0) return;
    if (!Number.isFinite(textWidth) || textWidth <= 0) return;

    const rawTarget = currentFontSize * (availableWidth / textWidth);
    let fitted = roundHalfPx(clampFontSize(rawTarget, min, max));

    const previousInlineSize = text.style.fontSize;
    text.style.fontSize = `${fitted}px`;

    // Verify rendered width so floating-point / kerning rounding never causes overflow.
    const verifiedWidth = text.getBoundingClientRect().width;
    if (verifiedWidth > availableWidth + 0.25 && fitted > min) {
      const adjusted = roundHalfPx(
        clampFontSize(fitted * (availableWidth / verifiedWidth), min, max),
      );
      fitted = Math.min(fitted - 0.5, adjusted);
      fitted = Math.max(min, fitted);
    } else if (previousInlineSize) {
      text.style.fontSize = previousInlineSize;
    } else {
      text.style.removeProperty("font-size");
    }

    setFontSize((prev) => (prev === fitted ? prev : fitted));
  }, [containerRef, max, min, textRef]);

  useEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    let cancelled = false;

    const scheduleMeasure = () => {
      if (cancelled) return;
      window.requestAnimationFrame(() => {
        if (!cancelled) {
          measure();
        }
      });
    };

    scheduleMeasure();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        scheduleMeasure();
      });
      resizeObserver.observe(container);
    }

    const fontSet = typeof document !== "undefined" ? document.fonts : undefined;
    if (fontSet?.ready) {
      void fontSet.ready.then(() => {
        scheduleMeasure();
      });
    }

    const handleFontsLoaded = () => {
      scheduleMeasure();
    };
    fontSet?.addEventListener?.("loadingdone", handleFontsLoaded);

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      fontSet?.removeEventListener?.("loadingdone", handleFontsLoaded);
    };
  }, [containerRef, measure, textRef]);

  return fontSize;
}

export default useFitText;
