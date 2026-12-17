"use client";

import { GoldSeal } from "@/components/book/art";
import type { StampInfo } from "@/lib/story/types";

export const PEOPLES_PICK_MIN_STAMPS = 3;

export function getPeoplesPickId(
  stamps: Record<string, StampInfo>,
  itemIds: readonly string[],
): string | null {
  let bestId: string | null = null;
  let bestCount = 0;
  let isTie = false;
  const seen = new Set<string>();

  for (const id of itemIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const count = stamps[id]?.count ?? 0;
    if (count > bestCount) {
      bestCount = count;
      bestId = id;
      isTie = false;
    } else if (count === bestCount && count > 0) {
      isTie = true;
    }
  }

  if (bestId === null || isTie || bestCount < PEOPLES_PICK_MIN_STAMPS) {
    return null;
  }

  return bestId;
}

export interface PeoplesPickBadgeProps {
  enabled?: boolean;
  className?: string;
}

export function PeoplesPickBadge({
  enabled = true,
  className = "",
}: PeoplesPickBadgeProps) {
  if (!enabled) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="People's Pick"
      title="People's Pick"
      className={`pointer-events-none inline-flex items-center justify-center select-none ${className}`.trim()}
    >
      <GoldSeal
        id="peoples-pick-seal"
        text="PEOPLE'S PICK"
        className="h-14 w-14 drop-shadow-sm"
      />
    </div>
  );
}

export default PeoplesPickBadge;
