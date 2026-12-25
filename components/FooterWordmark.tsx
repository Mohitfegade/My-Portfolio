"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useReducedMotion } from "framer-motion";
import {
  FIT_TEXT_SSR_FALLBACK_SIZE,
  FIT_TEXT_SSR_LINE_HEIGHT,
  useFitText,
} from "@/hooks/useFitText";
import {
  enqueueBootTask,
  startBootScheduler,
} from "@/lib/boot/scheduler";
import {
  HOVER_LIFT_EM,
  HOVER_TILT_DEG,
  NEIGHBOR_STRENGTH,
  resolveWordmarkText,
  WORDMARK_CASE,
  WORDMARK_TEXT,
} from "@/lib/footerConfig";
import {
  useInViewOnce,
  WORDMARK_HOVER_COLOR_MS,
  WORDMARK_HOVER_TRANSFORM_EASE,
  WORDMARK_HOVER_TRANSFORM_MS,
  WORDMARK_LEAVE_DURATION_MS,
} from "@/lib/footerMotion";
import { preloadPatSounds } from "@/lib/footerPatSound";
import WordmarkLetter from "./WordmarkLetter";

export interface FooterWordmarkProps {
  text?: string;
  letterCase?: "upper" | "as-typed";
}

const WORDMARK_CSS = `
.wordmark-letter {
  display: inline-block;
  color: #FFFDF8;
  transform-origin: 50% 90%;
  transform: translate3d(0, 0, 0) rotate(0deg);
  transition:
    transform ${WORDMARK_LEAVE_DURATION_MS}ms ease-out,
    color ${WORDMARK_HOVER_COLOR_MS}ms ease;
}

@media (hover: hover) {
  .wordmark-slot:hover > .wordmark-letter {
    color: #FF6A13;
    transform:
      translate3d(0, calc(-1 * var(--wm-lift)), 0)
      rotate(calc(var(--letter-sign, 1) * var(--wm-tilt)));
    transition:
      transform ${WORDMARK_HOVER_TRANSFORM_MS}ms ${WORDMARK_HOVER_TRANSFORM_EASE},
      color ${WORDMARK_HOVER_COLOR_MS}ms ease;
  }

  .wordmark-slot:hover + .wordmark-slot > .wordmark-letter,
  .wordmark-slot:has(+ .wordmark-slot:hover) > .wordmark-letter {
    transform:
      translate3d(0, calc(-1 * var(--wm-lift) * var(--wm-neighbor)), 0)
      rotate(calc(var(--letter-sign, 1) * var(--wm-tilt) * var(--wm-neighbor)));
    transition:
      transform ${WORDMARK_HOVER_TRANSFORM_MS}ms ${WORDMARK_HOVER_TRANSFORM_EASE},
      color ${WORDMARK_HOVER_COLOR_MS}ms ease;
  }
}

.wordmark-slot[data-touch-active="true"] > .wordmark-letter {
  color: #FF6A13;
  transform:
    translate3d(0, calc(-1 * var(--wm-lift)), 0)
    rotate(calc(var(--letter-sign, 1) * var(--wm-tilt)));
  transition:
    transform ${WORDMARK_HOVER_TRANSFORM_MS}ms ${WORDMARK_HOVER_TRANSFORM_EASE},
    color ${WORDMARK_HOVER_COLOR_MS}ms ease;
}

.wordmark-slot[data-touch-active="true"] + .wordmark-slot > .wordmark-letter,
.wordmark-slot:has(+ .wordmark-slot[data-touch-active="true"]) > .wordmark-letter {
  transform:
    translate3d(0, calc(-1 * var(--wm-lift) * var(--wm-neighbor)), 0)
    rotate(calc(var(--letter-sign, 1) * var(--wm-tilt) * var(--wm-neighbor)));
  transition:
    transform ${WORDMARK_HOVER_TRANSFORM_MS}ms ${WORDMARK_HOVER_TRANSFORM_EASE},
    color ${WORDMARK_HOVER_COLOR_MS}ms ease;
}

[data-reduced-motion="true"] .wordmark-letter {
  transform: none !important;
  transition: color ${WORDMARK_HOVER_COLOR_MS}ms ease;
}

[data-reduced-motion="true"] .wordmark-slot:hover > .wordmark-letter,
[data-reduced-motion="true"] .wordmark-slot[data-touch-active="true"] > .wordmark-letter,
[data-reduced-motion="true"] .wordmark-slot:hover + .wordmark-slot > .wordmark-letter,
[data-reduced-motion="true"] .wordmark-slot[data-touch-active="true"] + .wordmark-slot > .wordmark-letter,
[data-reduced-motion="true"] .wordmark-slot:has(+ .wordmark-slot:hover) > .wordmark-letter,
[data-reduced-motion="true"] .wordmark-slot:has(+ .wordmark-slot[data-touch-active="true"]) > .wordmark-letter {
  transform: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .wordmark-letter {
    transform: none !important;
    transition: color ${WORDMARK_HOVER_COLOR_MS}ms ease;
  }

  .wordmark-slot:hover > .wordmark-letter,
  .wordmark-slot[data-touch-active="true"] > .wordmark-letter,
  .wordmark-slot:hover + .wordmark-slot > .wordmark-letter,
  .wordmark-slot[data-touch-active="true"] + .wordmark-slot > .wordmark-letter,
  .wordmark-slot:has(+ .wordmark-slot:hover) > .wordmark-letter,
  .wordmark-slot:has(+ .wordmark-slot[data-touch-active="true"]) > .wordmark-letter {
    transform: none !important;
  }
}
`;

interface FitTextMeasurerProps {
  containerRef: RefObject<HTMLDivElement | null>;
  textRef: RefObject<HTMLSpanElement | null>;
  onFit: (size: number | null) => void;
}

function FitTextMeasurer({
  containerRef,
  textRef,
  onFit,
}: FitTextMeasurerProps) {
  const fittedFontSize = useFitText(containerRef, textRef, {
    min: 28,
    max: 320,
  });

  useEffect(() => {
    onFit(fittedFontSize);
  }, [fittedFontSize, onFit]);

  return null;
}

export function FooterWordmark({
  text = WORDMARK_TEXT,
  letterCase = WORDMARK_CASE,
}: FooterWordmarkProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const inView = useInViewOnce(containerRef, { threshold: 0.1 });
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [canMeasure, setCanMeasure] = useState(false);
  const [fittedFontSize, setFittedFontSize] = useState<number | null>(null);
  const taskSeqRef = useRef(0);

  useEffect(() => {
    if (inView) {
      preloadPatSounds();
    }
  }, [inView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || isNearViewport) return;

    if (typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px", threshold: 0 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [isNearViewport]);

  useEffect(() => {
    if (!isNearViewport || canMeasure) return;
    let cancelled = false;
    taskSeqRef.current += 1;

    enqueueBootTask({
      id: `footer-wordmark-fit-${taskSeqRef.current}`,
      priority: 90,
      run: () => {
        if (!cancelled) {
          setCanMeasure(true);
        }
      },
    });
    void startBootScheduler({ waitForPreloader: true });

    return () => {
      cancelled = true;
    };
  }, [isNearViewport, canMeasure]);

  const displayText = resolveWordmarkText(text, letterCase);
  const accessibleName = resolveWordmarkText(text, "as-typed");

  const wordTokens = useMemo(() => {
    const words = displayText.trim().split(/\s+/);
    let letterCursor = 0;
    return words.map((word) => {
      const letters = Array.from(word).map((char) => {
        const index = letterCursor;
        letterCursor += 1;
        return { char, index };
      });
      return { word, letters };
    });
  }, [displayText]);

  const cssVars = {
    "--wm-lift": `${HOVER_LIFT_EM}em`,
    "--wm-tilt": `${HOVER_TILT_DEG}deg`,
    "--wm-neighbor": NEIGHBOR_STRENGTH,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={accessibleName}
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
      style={cssVars}
      className="w-full overflow-x-clip overflow-y-visible pt-6 pb-6"
    >
      <style>{WORDMARK_CSS}</style>
      {canMeasure ? (
        <FitTextMeasurer
          containerRef={containerRef}
          textRef={textRef}
          onFit={setFittedFontSize}
        />
      ) : null}
      <span
        ref={textRef}
        aria-hidden="true"
        className="inline-flex items-baseline whitespace-nowrap font-display font-normal tracking-normal select-none"
        style={{
          fontSize:
            fittedFontSize !== null
              ? `${fittedFontSize}px`
              : FIT_TEXT_SSR_FALLBACK_SIZE,
          lineHeight: FIT_TEXT_SSR_LINE_HEIGHT,
          minHeight: `${FIT_TEXT_SSR_LINE_HEIGHT}em`,
          gap: "0.22em",
        }}
      >
        {wordTokens.map((group, wordIdx) => (
          <span
            key={`${group.word}-${wordIdx}`}
            className="inline-flex items-baseline"
          >
            {group.letters.map((item) => (
              <WordmarkLetter
                key={`${item.char}-${item.index}`}
                char={item.char}
                index={item.index}
                inView={inView}
                reducedMotion={prefersReducedMotion}
              />
            ))}
          </span>
        ))}
      </span>
    </div>
  );
}

export default FooterWordmark;
