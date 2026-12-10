"use client";

import { useState } from "react";
import Image from "next/image";
import type { GithubBadgeConfig } from "@/data/github";
import { isDevMode, isTodo } from "@/lib/todo";

export interface BadgeRowProps {
  badges: readonly GithubBadgeConfig[];
}

export function BadgeRow({ badges }: BadgeRowProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const devMode = isDevMode();

  const visibleBadges = badges
    .filter((b) => Boolean(b.image) && (!isTodo(b.image) || devMode) && !isTodo(b.title))
    .slice(0, 5);

  if (visibleBadges.length === 0) {
    return null;
  }

  const activeBadge =
    selectedIdx !== null ? visibleBadges[selectedIdx] ?? null : null;

  return (
    <div className="mt-6 w-full max-w-[300px]">
      <div className="flex items-center justify-center gap-3 pb-3">
        {visibleBadges.map((badge, idx) => {
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={`${badge.title}-${idx}`}
              type="button"
              aria-label={`Achievement: ${badge.title}. ${badge.description}`}
              aria-pressed={isSelected}
              onClick={() => setSelectedIdx((prev) => (prev === idx ? null : idx))}
              onFocus={() => setSelectedIdx(idx)}
              className={`relative h-14 w-14 shrink-0 rounded-full border-2 bg-[#FAF7F2] p-1 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] motion-reduce:hover:translate-y-0 sm:h-16 sm:w-16 ${
                isSelected ? "border-[#FF6A13]" : "border-[#14110F]/15"
              }`}
            >
              <Image
                src={badge.image}
                alt={badge.title}
                width={56}
                height={56}
                unoptimized
                loading="lazy"
                className="h-full w-full rounded-full object-cover"
              />
              {badge.count && badge.count > 1 ? (
                <span className="absolute -bottom-1 -right-1 rounded-full border border-[#FFFDF8] bg-[#14110F] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-[#FFFDF8]">
                  x{badge.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Thin ink underline bar */}
      <div aria-hidden="true" className="h-[2px] w-full bg-[#14110F]" />

      <div aria-live="polite" className="mt-3 text-center">
        {activeBadge ? (
          <>
            <p className="font-sans text-sm font-bold text-[#14110F]">
              {activeBadge.title}
            </p>
            <p className="mt-0.5 font-sans text-xs text-[#14110F]/65">
              {activeBadge.description}
            </p>
          </>
        ) : (
          <>
            <p className="font-sans text-sm font-bold text-[#14110F]">
              {visibleBadges.length}{" "}
              {visibleBadges.length === 1 ? "achievement" : "achievements"}
            </p>
            <p className="mt-0.5 font-sans text-xs text-[#14110F]/65">
              Pick a badge to see what earned it
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default BadgeRow;
