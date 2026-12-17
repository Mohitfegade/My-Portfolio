"use client";

import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import type { GithubTotals } from "@/lib/github/types";
import { useCountUp, useInViewOnce } from "@/lib/sectionMotion";

export interface GithubStatsProps {
  totals: GithubTotals;
  joinedMonthYear: string;
  fetchedDateLabel: string;
  includePrivate?: boolean;
}

function StatCell({
  label,
  value,
  active,
  reducedMotion,
}: {
  label: string;
  value: number;
  active: boolean;
  reducedMotion: boolean;
}) {
  const animated = useCountUp(value, active, 850);
  const displayValue = reducedMotion ? value : animated;

  return (
    <div className="flex flex-col-reverse justify-end gap-1 px-3 py-2 first:pl-0 last:pr-0 lg:px-4 lg:py-0">
      <dt className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
        {label}
      </dt>
      <dd className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] lg:text-[48px]">
        <span aria-hidden="true">{displayValue.toLocaleString("en-US")}</span>
        <span className="sr-only">{value.toLocaleString("en-US")}</span>
      </dd>
    </div>
  );
}

export function GithubStats({
  totals,
  joinedMonthYear,
  fetchedDateLabel,
  includePrivate = false,
}: GithubStatsProps) {
  const listRef = useRef<HTMLDListElement>(null);
  const inView = useInViewOnce(listRef, { threshold: 0.15 });
  const prefersReducedMotion = Boolean(useReducedMotion());

  const cells = [
    { key: "contributions", label: "contributions", value: totals.contributions },
    { key: "commits", label: "commits", value: totals.commits },
    { key: "prs", label: "pull requests", value: totals.pullRequests },
    { key: "issues", label: "issues filed", value: totals.issues },
    { key: "repos", label: "public repos", value: totals.publicRepos },
    { key: "stars", label: "stars on them", value: totals.stars },
  ] as const;

  return (
    <div className="mt-[12px] border-t border-[#14110F]/12 pt-[10px]">
      <dl
        ref={listRef}
        className="grid grid-cols-2 divide-y divide-[#14110F]/12 md:grid-cols-3 lg:grid-cols-6 lg:divide-y-0 lg:divide-x"
      >
        {cells.map((cell) => (
          <StatCell
            key={cell.key}
            label={cell.label}
            value={cell.value}
            active={inView}
            reducedMotion={prefersReducedMotion}
          />
        ))}
      </dl>

      <p className="mt-[12px] font-mono text-[12px] leading-snug text-[#14110F]/65 lg:truncate">
        Everything since {joinedMonthYear || "joining"}, when I joined GitHub.
        Every tick is a day I contributed. From GitHub, {fetchedDateLabel}.
        {!includePrivate ? " Public activity only." : ""}
      </p>
    </div>
  );
}

export default GithubStats;
