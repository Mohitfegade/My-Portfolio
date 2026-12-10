"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { BentoCard } from "@/components/BentoCard";
import type { LocationInfo } from "@/types/about";
import aboutData from "@/data/about";

export interface LocationTileProps {
  location?: LocationInfo;
  className?: string;
}

const CLOCK_PLACEHOLDER = "--:--:-- IST";

function formatTimezoneClock(timezone: string): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      hourCycle: "h23",
    }).format(new Date());
    return `${formatted} IST`;
  } catch {
    return CLOCK_PLACEHOLDER;
  }
}

export function LocationTile({
  location = aboutData.location,
  className = "",
}: LocationTileProps) {
  // Keep SSR and initial hydration identical to avoid hydration mismatches.
  const [clockText, setClockText] = useState<string>(CLOCK_PLACEHOLDER);

  useEffect(() => {
    const updateClock = () => {
      setClockText(formatTimezoneClock(location.timezone));
    };

    const initialTimer = window.setTimeout(updateClock, 0);
    const intervalId = window.setInterval(updateClock, 1000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [location.timezone]);

  return (
    <BentoCard
      as="article"
      tilt
      maxTiltDeg={3}
      hoverLift
      ariaLabel={location.label}
      className={`flex h-full flex-col justify-between gap-4 p-5 sm:p-6 ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#14110F]/65">
          <MapPin className="h-3.5 w-3.5 text-[#FF6A13]" aria-hidden="true" />
          LOCATION
        </span>

        <time
          aria-live="off"
          aria-label={`Local time in ${location.city}: ${clockText}`}
          className="rounded-full border border-[#D8D0C4] bg-[#FAF7F2] px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-[#14110F]"
        >
          {clockText}
        </time>
      </div>

      {/* Flat warm-gray geometric vector map representing Pune's Mula-Mutha river confluence & urban grid */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D8D0C4] bg-[#FAF7F2]">
        <svg
          viewBox="0 0 320 156"
          className="block h-36 w-full sm:h-40"
          aria-hidden="true"
          focusable="false"
        >
          {/* Base canvas */}
          <rect x="0" y="0" width="320" height="156" fill="#FAF7F2" />

          {/* Urban city blocks */}
          <g fill="#E9E3DA">
            {/* Northwest / Aundh-Baner sector */}
            <rect x="14" y="14" width="48" height="26" rx="4" />
            <rect x="70" y="14" width="44" height="22" rx="4" />
            <rect x="18" y="48" width="36" height="30" rx="4" />
            <rect x="62" y="44" width="42" height="24" rx="4" />

            {/* North / Khadki-Viman sector */}
            <rect x="128" y="14" width="54" height="24" rx="4" />
            <rect x="192" y="14" width="52" height="28" rx="4" />
            <rect x="254" y="16" width="52" height="30" rx="4" />
            <rect x="194" y="50" width="46" height="22" rx="4" />
            <rect x="250" y="54" width="56" height="22" rx="4" />

            {/* Central / Shivajinagar-Deccan core */}
            <rect x="116" y="48" width="32" height="22" rx="4" />
            <rect x="132" y="92" width="44" height="24" rx="4" />
            <rect x="184" y="92" width="42" height="22" rx="4" />

            {/* Southwest / Kothrud-Parvati sector */}
            <rect x="14" y="90" width="40" height="26" rx="4" />
            <rect x="62" y="88" width="46" height="24" rx="4" />
            <rect x="16" y="124" width="52" height="20" rx="4" />
            <rect x="76" y="120" width="48" height="24" rx="4" />

            {/* Southeast / Koregaon-Hadapsar sector */}
            <rect x="134" y="124" width="48" height="20" rx="4" />
            <rect x="190" y="122" width="54" height="22" rx="4" />
            <rect x="242" y="94" width="64" height="24" rx="4" />
            <rect x="252" y="124" width="54" height="20" rx="4" />
          </g>

          {/* Secondary street grid */}
          <g
            fill="none"
            stroke="#D8D0C4"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 8 42 L 116 42" />
            <path d="M 122 8 L 122 148" />
            <path d="M 186 8 L 186 148" />
            <path d="M 246 8 L 246 148" />
            <path d="M 8 118 L 312 118" />
            <path d="M 58 8 L 58 148" />
          </g>

          {/* Mula-Mutha River confluence */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Mula tributary from NW */}
            <path
              d="M -6 30 C 44 36, 78 52, 114 66 C 134 74, 148 78, 162 78"
              stroke="#D8D0C4"
              strokeWidth="10"
            />
            {/* Mutha tributary from SW */}
            <path
              d="M -6 132 C 42 122, 86 108, 122 92 C 140 84, 150 78, 162 78"
              stroke="#D8D0C4"
              strokeWidth="9"
            />
            {/* Combined Mula-Mutha flowing East */}
            <path
              d="M 162 78 C 198 78, 224 88, 260 84 C 284 82, 304 76, 326 78"
              stroke="#D8D0C4"
              strokeWidth="11"
            />
          </g>

          {/* Major arterial corridors & river bridges */}
          <g
            fill="none"
            stroke="#BDB3A5"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Outer Pune ring corridor */}
            <rect x="26" y="20" width="268" height="116" rx="28" />
            {/* Ganeshkhind / FC / Tilak arterial axis */}
            <path d="M 38 14 C 78 46, 120 68, 160 78 C 196 86, 238 112, 278 146" />
            {/* Karve / Nagar Road axis */}
            <path d="M 16 106 C 72 98, 118 88, 160 78 C 202 68, 248 52, 304 34" />
            {/* North-South spine & Sangam bridge */}
            <path d="M 160 8 L 160 148" />
          </g>
        </svg>

        {/* Centered pulsing orange pin over Pune */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <span className="relative flex items-center justify-center">
            <span className="absolute h-8 w-8 rounded-full bg-[#FF6A13]/30 motion-safe:animate-ping motion-reduce:hidden" />
            <span className="absolute h-6 w-6 rounded-full bg-[#FF6A13]/20" />
            <span className="relative h-3.5 w-3.5 rounded-full border-2 border-[#FFFDF8] bg-[#FF6A13] shadow-[0_2px_6px_rgba(20,17,15,0.22)]" />
          </span>
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <p className="font-sans text-base font-semibold tracking-tight text-[#14110F] sm:text-lg">
          {location.label}
        </p>
        <span className="shrink-0 font-mono text-[11px] text-[#14110F]/60">
          {location.timezone}
        </span>
      </div>
    </BentoCard>
  );
}

export default LocationTile;
