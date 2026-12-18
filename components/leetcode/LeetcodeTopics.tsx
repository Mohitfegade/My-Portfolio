import type { LeetcodeTopicCount } from "@/lib/leetcode/types";

export interface LeetcodeTopicsProps {
  topics: readonly LeetcodeTopicCount[];
  maxItems?: number;
}

/**
 * Compact "Most solved topics" pill cluster displayed right above
 * LeetCode's "Every day of the week" bars inside the Activity card.
 */
export function LeetcodeTopics({
  topics,
  maxItems = 5,
}: LeetcodeTopicsProps) {
  const topTopics = topics
    .filter((t) => t.name && t.count > 0)
    .slice(0, maxItems);

  if (topTopics.length === 0) return null;

  return (
    <div className="mt-1.5 border-t border-[#14110F]/10 px-1 pt-2 pb-0.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-sans text-[12px] font-bold leading-none text-[#14110F]">
          Most solved topics
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#14110F]/50">
          Top {topTopics.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {topTopics.map((topic, idx) => (
          <span
            key={topic.name}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#14110F]/14 bg-[#FAF7F2] px-2.5 py-0.5 font-sans text-[11px] font-medium leading-tight text-[#14110F]"
          >
            <span className="truncate">{topic.name}</span>
            <span
              className={`font-mono text-[10px] font-bold tabular-nums ${
                idx === 0 ? "text-[#FF6A13]" : "text-[#14110F]/70"
              }`}
            >
              {topic.count}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default LeetcodeTopics;
