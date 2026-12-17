"use client";

import { useSyncExternalStore } from "react";
import { InkStamp } from "@/components/book/art";
import type { SpreadId } from "@/lib/story/types";
import {
  PASSPORT_UPDATED_EVENT,
  getVisitedChapters,
  getVisitorStamps,
} from "@/lib/story/visitorPassport";

export type PassportChapterSlot = {
  id: SpreadId;
  label: string;
  color: string;
};

interface PassportSnapshot {
  visited: readonly SpreadId[];
  stamps: readonly string[];
}

const EMPTY_PASSPORT_SNAPSHOT: PassportSnapshot = {
  visited: [],
  stamps: [],
};

let cachedPassportKey = "";
let cachedPassportSnapshot: PassportSnapshot = EMPTY_PASSPORT_SNAPSHOT;

function getPassportSnapshot(): PassportSnapshot {
  const visited = getVisitedChapters();
  const stamps = getVisitorStamps();
  const key = `${visited.join("\0")}::${stamps.join("\0")}`;

  if (key === cachedPassportKey) {
    return cachedPassportSnapshot;
  }

  cachedPassportKey = key;
  cachedPassportSnapshot =
    visited.length === 0 && stamps.length === 0
      ? EMPTY_PASSPORT_SNAPSHOT
      : { visited, stamps };

  return cachedPassportSnapshot;
}

function getServerPassportSnapshot(): PassportSnapshot {
  return EMPTY_PASSPORT_SNAPSHOT;
}

function subscribeToPassport(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handlePassportUpdate = () => {
    onStoreChange();
  };

  window.addEventListener(PASSPORT_UPDATED_EVENT, handlePassportUpdate);
  window.addEventListener("storage", handlePassportUpdate);

  return () => {
    window.removeEventListener(PASSPORT_UPDATED_EVENT, handlePassportUpdate);
    window.removeEventListener("storage", handlePassportUpdate);
  };
}

export interface VisitorPassportPanelProps {
  chapters: readonly PassportChapterSlot[];
  totalStampableItems: number;
  compact?: boolean;
}

export function VisitorPassportPanel({
  chapters,
  totalStampableItems,
  compact = false,
}: VisitorPassportPanelProps) {
  const passport = useSyncExternalStore(
    subscribeToPassport,
    getPassportSnapshot,
    getServerPassportSnapshot,
  );

  const visitedSet = new Set<SpreadId>(passport.visited);
  const visitedChapterCount = chapters.reduce(
    (count, chapter) => (visitedSet.has(chapter.id) ? count + 1 : count),
    0,
  );

  const collectedCount = passport.stamps.length;
  const safeTotal =
    Number.isFinite(totalStampableItems) && totalStampableItems > 0
      ? Math.floor(totalStampableItems)
      : 0;

  const collectionCopy =
    safeTotal === 0
      ? `You collected ${collectedCount} stamps`
      : `You collected ${collectedCount} of ${safeTotal}`;

  return (
    <div
      className={`rounded-xl border border-[#14110F]/15 bg-[#FFFDF8]/85 text-[#14110F] ${
        compact ? "p-2.5" : "p-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14110F]/12 pb-1.5">
        <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#14110F]">
          VISITOR PASSPORT · {visitedChapterCount}/{chapters.length}
        </p>
        <p className="font-mono text-[9.5px] font-medium tabular-nums text-[#D0372A]">
          {collectionCopy}
        </p>
      </div>

      <div
        role="list"
        aria-label="Chapters explored"
        className={`mt-2 grid gap-1.5 ${compact ? "grid-cols-3" : "grid-cols-3"}`}
      >
        {chapters.map((chapter) => {
          const isStamped = visitedSet.has(chapter.id);
          return (
            <div
              key={chapter.id}
              role="listitem"
              aria-label={`${chapter.label} chapter: ${isStamped ? "stamped" : "not yet opened"}`}
              className={`flex items-center justify-center rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                isStamped
                  ? "border-[#14110F]/25 bg-[#FAF7F2]"
                  : "border-dashed border-[#14110F]/25 bg-transparent"
              }`}
            >
              {isStamped ? (
                <InkStamp
                  id={`vp-${chapter.id}`}
                  text={chapter.label}
                  color={chapter.color}
                  className="h-auto w-[72px]"
                />
              ) : (
                <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#14110F]/45">
                  {chapter.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VisitorPassportPanel;
