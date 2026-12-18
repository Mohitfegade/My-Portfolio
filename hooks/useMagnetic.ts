"use client";

import type { RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap/core";
import { MEDIA_QUERIES } from "@/lib/gsap/media";

export interface UseMagneticOptions<
  Z extends HTMLElement = HTMLElement,
  B extends HTMLElement = HTMLElement,
  I extends HTMLElement = HTMLElement,
> {
  zoneRef: RefObject<Z | null>;
  buttonRef: RefObject<B | null>;
  innerRef?: RefObject<I | null>;
  paddingX?: number;
  maxX?: number;
  maxY?: number;
  strength?: number;
  innerFactor?: number;
  disabled?: boolean;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const isNonMousePointer = (event: PointerEvent): boolean =>
  event.pointerType === "touch" || event.pointerType === "pen";

/**
 * Attaches a GPU-only magnetic pull effect to a stationary zone wrapper.
 * Caches button geometry on pointerenter/resize (zero layout reads in pointermove)
 * and only activates under fine-pointer, hover-capable, reduced-motion-safe media queries.
 */
export function useMagnetic<
  Z extends HTMLElement = HTMLElement,
  B extends HTMLElement = HTMLElement,
  I extends HTMLElement = HTMLElement,
>({
  zoneRef,
  buttonRef,
  innerRef,
  paddingX = 12,
  maxX: maxXProp,
  maxY = 8,
  strength = 0.35,
  innerFactor = 0.5,
  disabled = false,
}: UseMagneticOptions<Z, B, I>): void {
  const maxX = maxXProp ?? paddingX;

  useGSAP(
    () => {
      const zone = zoneRef.current;
      const button = buttonRef.current;
      if (!zone || !button || disabled) return;

      const inner = innerRef?.current ?? null;
      const targets = inner ? [button, inner] : button;
      const mm = gsap.matchMedia();

      mm.add(MEDIA_QUERIES.MAGNETIC_ACTIVE, () => {
        let cachedCenter: { x: number; y: number } | null = null;

        const measure = () => {
          const rect = button.getBoundingClientRect();
          const currentX = Number(gsap.getProperty(button, "x")) || 0;
          const currentY = Number(gsap.getProperty(button, "y")) || 0;
          cachedCenter = {
            x: rect.left + rect.width / 2 - currentX,
            y: rect.top + rect.height / 2 - currentY,
          };
        };

        const onPointerEnter = (event: PointerEvent) => {
          if (isNonMousePointer(event)) return;
          button.style.willChange = "transform";
          if (inner) inner.style.willChange = "transform";
          measure();
        };

        const onPointerMove = (event: PointerEvent) => {
          if (isNonMousePointer(event) || !cachedCenter) return;

          const x = clamp((event.clientX - cachedCenter.x) * strength, -maxX, maxX);
          const y = clamp((event.clientY - cachedCenter.y) * strength, -maxY, maxY);

          gsap.to(button, {
            x,
            y,
            duration: 0.45,
            ease: "power3.out",
            overwrite: "auto",
          });

          if (inner) {
            gsap.to(inner, {
              x: x * innerFactor,
              y: y * innerFactor,
              duration: 0.45,
              ease: "power3.out",
              overwrite: "auto",
            });
          }
        };

        const resetMagnetic = (event: PointerEvent) => {
          if (isNonMousePointer(event)) return;
          button.style.willChange = "auto";
          if (inner) inner.style.willChange = "auto";

          gsap.to(targets, {
            x: 0,
            y: 0,
            duration: 0.9,
            ease: "elastic.out(1, 0.35)",
            overwrite: "auto",
          });
        };

        const onResize = () => {
          measure();
        };

        zone.addEventListener("pointerenter", onPointerEnter, { passive: true });
        zone.addEventListener("pointermove", onPointerMove, { passive: true });
        zone.addEventListener("pointerleave", resetMagnetic, { passive: true });
        zone.addEventListener("pointercancel", resetMagnetic, { passive: true });
        window.addEventListener("resize", onResize, { passive: true });

        return () => {
          zone.removeEventListener("pointerenter", onPointerEnter);
          zone.removeEventListener("pointermove", onPointerMove);
          zone.removeEventListener("pointerleave", resetMagnetic);
          zone.removeEventListener("pointercancel", resetMagnetic);
          window.removeEventListener("resize", onResize);

          gsap.killTweensOf(targets);
          gsap.set(targets, { clearProps: "x,y" });
          button.style.willChange = "auto";
          if (inner) inner.style.willChange = "auto";
          cachedCenter = null;
        };
      });

      return () => {
        mm.revert();
        gsap.killTweensOf(targets);
        button.style.willChange = "auto";
        if (inner) inner.style.willChange = "auto";
      };
    },
    {
      scope: zoneRef,
      dependencies: [disabled, maxX, maxY, strength, innerFactor],
      revertOnUpdate: true,
    },
  );
}
