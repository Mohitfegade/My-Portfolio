"use client";

import { useState } from "react";
import Image from "next/image";
import type { LeetcodeData } from "@/lib/leetcode/types";

export interface LeetcodeBadgesProps {
  badges: readonly LeetcodeData["badges"][number][];
}

function getBadgeSrc(badge: LeetcodeData["badges"][number]): string {
  const record = badge as unknown as Record<string, unknown>;
  for (const key of ["icon", "iconUrl", "image", "imageUrl", "src"]) {
    const val = record[key];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "";
}

function getBadgeLabel(badge: LeetcodeData["badges"][number]): string {
  const record = badge as unknown as Record<string, unknown>;
  for (const key of ["displayName", "name", "title", "label"]) {
    const val = record[key];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "LeetCode badge";
}

function getBadgeKey(badge: LeetcodeData["badges"][number], idx: number): string {
  const record = badge as unknown as Record<string, unknown>;
  if (typeof record.id === "string" && record.id.trim()) {
    return record.id;
  }
  return `${getBadgeLabel(badge)}-${idx}`;
}

export function LeetcodeBadges({ badges }: LeetcodeBadgesProps) {
  const [failedKeys, setFailedKeys] = useState<ReadonlySet<string>>(() => new Set());

  if (badges.length === 0) {
    return null;
  }

  const visibleBadges = badges
    .map((badge, idx) => ({
      key: getBadgeKey(badge, idx),
      src: getBadgeSrc(badge),
      label: getBadgeLabel(badge),
    }))
    .filter((item) => Boolean(item.src) && !failedKeys.has(item.key))
    .slice(0, 5);

  if (visibleBadges.length === 0) {
    return null;
  }

  const totalCount = Math.max(visibleBadges.length, badges.length - failedKeys.size);

  const handleImageError = (key: string) => {
    setFailedKeys((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  return (
    <div className="mt-[10px] w-full max-w-[320px]">
      <div className="flex items-center justify-center gap-2.5 pb-2">
        {visibleBadges.map((badge) => (
          <div
            key={badge.key}
            title={badge.label}
            className="relative h-14 w-14 shrink-0 rounded-full border border-[#14110F]/15 bg-[#FAF7F2] p-1"
          >
            <Image
              src={badge.src}
              alt={badge.label}
              width={56}
              height={56}
              unoptimized
              loading="lazy"
              onError={() => handleImageError(badge.key)}
              className="h-full w-full rounded-full object-contain"
            />
          </div>
        ))}
      </div>

      {/* Thin ink underline bar */}
      <div aria-hidden="true" className="h-[1.5px] w-full bg-[#14110F]" />

      <div className="mt-2 text-center">
        <p className="font-sans text-sm font-bold text-[#14110F]">
          {totalCount} {totalCount === 1 ? "badge" : "badges"}
        </p>
      </div>
    </div>
  );
}

export default LeetcodeBadges;
