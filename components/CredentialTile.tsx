"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ExternalLink, RotateCw } from "lucide-react";
import BentoCard from "@/components/BentoCard";
import aboutData from "@/data/about";
import { SECTION_EASE } from "@/lib/sectionMotion";
import { isDevMode, isTodo, TODO_DEV_OUTLINE_CLASS } from "@/lib/todo";
import type { CredentialEmblem, CredentialItem } from "@/types/about";

export interface CredentialTileProps {
  credentials?: readonly CredentialItem[];
  className?: string;
}

/**
 * Generic flat geometric vector emblems in ink (#14110F), warm gray (#D8D0C4),
 * and accent orange (#FF6A13). Intentionally abstract — not brand logos.
 */
function CredentialEmblemIcon({ emblem }: { emblem: CredentialEmblem }) {
  switch (emblem) {
    case "orbit":
      return (
        <svg
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="h-9 w-9 shrink-0"
        >
          <circle
            cx="20"
            cy="20"
            r="14"
            stroke="#D8D0C4"
            strokeWidth="1.5"
          />
          <ellipse
            cx="20"
            cy="20"
            rx="16"
            ry="7"
            transform="rotate(-28 20 20)"
            stroke="#14110F"
            strokeWidth="1.75"
          />
          <circle cx="20" cy="20" r="5" fill="#14110F" />
          <circle cx="31" cy="12" r="3.5" fill="#FF6A13" />
          <circle cx="9.5" cy="27.5" r="2" fill="#D8D0C4" />
        </svg>
      );
    case "nodes":
      return (
        <svg
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="h-9 w-9 shrink-0"
        >
          <path
            d="M11 28L20 11L30 25L11 28Z"
            stroke="#D8D0C4"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <line
            x1="20"
            y1="11"
            x2="20"
            y2="23"
            stroke="#14110F"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          <circle cx="20" cy="11" r="4.5" fill="#FF6A13" />
          <circle cx="11" cy="28" r="4" fill="#14110F" />
          <circle cx="30" cy="25" r="4" fill="#14110F" />
        </svg>
      );
    case "signal":
      return (
        <svg
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="h-9 w-9 shrink-0"
        >
          <path
            d="M11 11C20.941 11 29 19.059 29 29"
            stroke="#D8D0C4"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
          <path
            d="M11 18C17.075 18 22 22.925 22 29"
            stroke="#FF6A13"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
          <circle cx="11.5" cy="28.5" r="4.5" fill="#14110F" />
          <circle cx="29" cy="11" r="3" fill="#FF6A13" />
        </svg>
      );
  }
}

interface SingleBadgeProps {
  item: CredentialItem;
  reduceMotion: boolean;
  isTouchDevice: boolean;
  devMode: boolean;
}

function SingleCredentialBadge({
  item,
  reduceMotion,
  isTouchDevice,
  devMode,
}: SingleBadgeProps) {
  const [toggled, setToggled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissedHover, setDismissedHover] = useState(false);

  const isHoverActive = !isTouchDevice && hovered && !dismissedHover;
  const isFocusActive = !isTouchDevice && focused && !dismissedHover;
  const isFlipped = toggled || isHoverActive || isFocusActive;

  const oneLinerIsTodo = isTodo(item.oneLiner);
  const yearIsTodo = isTodo(item.year);
  const linkIsTodo = isTodo(item.link);

  const hasValidOneLiner = !oneLinerIsTodo && item.oneLiner.trim().length > 0;
  const hasValidYear = !yearIsTodo && item.year.trim().length > 0;
  const hasValidLink = !linkIsTodo && item.link.trim().length > 0;
  const showFallbackSummary = !devMode && !hasValidOneLiner && !hasValidYear;

  const handleToggle = () => {
    if (isFlipped) {
      setToggled(false);
      if (hovered || focused) {
        setDismissedHover(true);
      }
    } else {
      setDismissedHover(false);
      setToggled(true);
    }
  };

  const handleMouseEnter = () => {
    if (isTouchDevice) return;
    setDismissedHover(false);
    setHovered(true);
  };

  const handleMouseLeave = () => {
    if (isTouchDevice) return;
    setHovered(false);
    setDismissedHover(false);
  };

  const handleFocus = () => {
    if (isTouchDevice) return;
    setFocused(true);
  };

  const handleBlur = () => {
    setFocused(false);
    setDismissedHover(false);
  };

  const ariaDetails = [
    item.name,
    item.organization,
    isFlipped && hasValidOneLiner ? item.oneLiner : null,
    isFlipped && hasValidYear ? item.year : null,
    isFlipped ? "Press to show front." : "Press to reveal details.",
  ]
    .filter(Boolean)
    .join(" — ");

  const frontFace = (
    <div
      aria-hidden={isFlipped}
      className="flex h-full w-full flex-col justify-between rounded-[18px] border border-[#D8D0C4] bg-[#FAF7F2] p-4 text-left"
    >
      <div className="flex items-start justify-between gap-2">
        <CredentialEmblemIcon emblem={item.emblem} />
        <span
          aria-hidden="true"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#D8D0C4] bg-[#FFFDF8] text-[#14110F]/60"
        >
          <RotateCw className="h-3 w-3" />
        </span>
      </div>

      <div className="mt-4">
        <h3 className="font-sans text-[15px] font-semibold leading-snug text-[#14110F]">
          {item.name}
        </h3>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#14110F]/70">
          {item.organization}
        </p>
      </div>
    </div>
  );

  const backFace = (
    <div
      aria-hidden={!isFlipped}
      className="flex h-full w-full flex-col justify-between rounded-[18px] border border-[#14110F]/25 bg-[#FFFDF8] p-4 text-left"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#14110F]/75">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#FF6A13]"
          />
          {item.organization}
        </span>

        {hasValidYear ? (
          <span className="rounded-full bg-[#14110F] px-2 py-0.5 font-mono text-[10px] font-medium text-[#FFFDF8]">
            {item.year}
          </span>
        ) : devMode && yearIsTodo ? (
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${TODO_DEV_OUTLINE_CLASS}`}
          >
            TODO
          </span>
        ) : null}
      </div>

      <div className="my-2">
        {hasValidOneLiner ? (
          <p className="font-sans text-[13px] leading-relaxed text-[#14110F]/90">
            {item.oneLiner}
          </p>
        ) : devMode && oneLinerIsTodo ? (
          <div
            className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider ${TODO_DEV_OUTLINE_CLASS}`}
          >
            TODO
          </div>
        ) : showFallbackSummary ? (
          <div>
            <p className="font-sans text-[14px] font-semibold leading-snug text-[#14110F]">
              {item.name}
            </p>
            <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#14110F]/70">
              {item.organization}
            </p>
          </div>
        ) : (
          <p className="font-sans text-[14px] font-semibold leading-snug text-[#14110F]">
            {item.name}
          </p>
        )}
      </div>

      <div className="flex min-h-[18px] items-center justify-between gap-2">
        {hasValidLink ? (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#14110F]/70">
            Verified link
          </span>
        ) : devMode && linkIsTodo ? (
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${TODO_DEV_OUTLINE_CLASS}`}
          >
            TODO
          </span>
        ) : (
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#14110F]/60">
            {item.name}
          </span>
        )}
      </div>
    </div>
  );

  const useInstantOrOpacitySwap = reduceMotion || isTouchDevice;

  return (
    <div
      className="relative min-h-[156px] sm:min-h-[168px]"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        aria-pressed={isFlipped}
        aria-label={ariaDetails}
        onClick={handleToggle}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="relative block h-full min-h-[156px] w-full cursor-pointer rounded-[18px] bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] sm:min-h-[168px]"
        style={useInstantOrOpacitySwap ? undefined : { perspective: 1000 }}
      >
        {useInstantOrOpacitySwap ? (
          <div className="relative h-full min-h-[156px] w-full sm:min-h-[168px]">
            <motion.div
              initial={false}
              animate={{ opacity: isFlipped ? 0 : 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="absolute inset-0"
              style={{ pointerEvents: isFlipped ? "none" : "auto" }}
            >
              {frontFace}
            </motion.div>
            <motion.div
              initial={false}
              animate={{ opacity: isFlipped ? 1 : 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="absolute inset-0"
              style={{ pointerEvents: isFlipped ? "auto" : "none" }}
            >
              {backFace}
            </motion.div>
          </div>
        ) : (
          <motion.div
            initial={false}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.45, ease: SECTION_EASE }}
            className="relative h-full min-h-[156px] w-full sm:min-h-[168px]"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div
              className="absolute inset-0"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
              }}
            >
              {frontFace}
            </div>
            <div
              className="absolute inset-0"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              {backFace}
            </div>
          </motion.div>
        )}
      </button>

      {isFlipped && hasValidLink ? (
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${item.name} credential link`}
          className="absolute right-3 bottom-3 z-10 inline-flex items-center gap-1 rounded-full border border-[#D8D0C4] bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#14110F] transition-colors hover:border-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          <span>Link</span>
          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}

export function CredentialTile({
  credentials = aboutData.credentials,
  className = "",
}: CredentialTileProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const devMode = isDevMode();

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(hover: none), (pointer: coarse)");
    const updateTouchState = () => setIsTouchDevice(mediaQuery.matches);
    updateTouchState();
    mediaQuery.addEventListener("change", updateTouchState);
    return () => mediaQuery.removeEventListener("change", updateTouchState);
  }, []);

  if (!credentials.length) return null;

  return (
    <BentoCard
      as="section"
      ariaLabel="Credentials and communities"
      className={`p-5 sm:p-6 ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#14110F]/70">
          CREDENTIALS &amp; COMMUNITIES
        </p>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#14110F]/55">
          {String(credentials.length).padStart(2, "0")}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {credentials.map((item) => (
          <SingleCredentialBadge
            key={item.id}
            item={item}
            reduceMotion={prefersReducedMotion}
            isTouchDevice={isTouchDevice}
            devMode={devMode}
          />
        ))}
      </div>
    </BentoCard>
  );
}

export default CredentialTile;
