"use client";

import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Camera,
  CircleDashed,
  Coffee,
  Compass,
  Film,
  Gamepad2,
  Headphones,
  Music,
  Palette,
  PenTool,
  Sparkles,
  Terminal,
} from "lucide-react";
import { BentoCard } from "@/components/BentoCard";
import aboutData from "@/data/about";
import {
  TODO_DEV_OUTLINE_CLASS,
  isTodo,
  shouldRenderTodoValue,
} from "@/lib/todo";

export interface InterestsTileProps {
  label?: string;
  value?: string;
  chips?: readonly string[];
  className?: string;
}

const CHIP_ICON_RULES: ReadonlyArray<{ pattern: RegExp; icon: LucideIcon }> = [
  { pattern: /\b(coffee|espresso|chai|tea|brew)\b/i, icon: Coffee },
  { pattern: /\b(photo|photography|camera)\b/i, icon: Camera },
  { pattern: /\b(film|cinema|movie|movies|anime)\b/i, icon: Film },
  {
    pattern: /\b(read|reading|book|books|sci-?fi|fiction|literature)\b/i,
    icon: BookOpen,
  },
  { pattern: /\b(music|guitar|piano|vinyl|playlist)\b/i, icon: Music },
  { pattern: /\b(podcast|audio|lofi|headphones)\b/i, icon: Headphones },
  { pattern: /\b(game|gaming|chess|puzzle)\b/i, icon: Gamepad2 },
  { pattern: /\b(design|sketch|art|draw|ui|figma)\b/i, icon: Palette },
  { pattern: /\b(write|writing|blog|journal|notes)\b/i, icon: PenTool },
  {
    pattern: /\b(travel|walk|walks|hike|run|running|explore|cycle|bike)\b/i,
    icon: Compass,
  },
  { pattern: /\b(open source|linux|cli|hack|tinker)\b/i, icon: Terminal },
];

function getChipIcon(chip: string): LucideIcon {
  for (const rule of CHIP_ICON_RULES) {
    if (rule.pattern.test(chip)) {
      return rule.icon;
    }
  }
  return Sparkles;
}

export function InterestsTile({
  label = aboutData.beyondCode.label,
  value = aboutData.beyondCode.value,
  chips = aboutData.beyondCode.chips,
  className = "",
}: InterestsTileProps) {
  if (!value.trim() || !shouldRenderTodoValue(value)) {
    return null;
  }

  if (isTodo(value)) {
    return (
      <BentoCard
        tilt
        maxTiltDeg={3}
        as="article"
        ariaLabel={`${label} placeholder`}
        className={`flex flex-col justify-between gap-3 p-6 sm:p-7 ${TODO_DEV_OUTLINE_CLASS} ${className}`.trim()}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#14110F]/70">
            {label}
          </p>
          <span className="rounded-full border border-dashed border-[#BDB3A5] bg-[#FAF7F2] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14110F]/70">
            TODO
          </span>
        </div>
        <p className="font-mono text-xs leading-relaxed text-[#14110F]/65">
          {value}
        </p>
      </BentoCard>
    );
  }

  const visibleChips = chips
    .filter((chip) => chip.trim().length > 0 && shouldRenderTodoValue(chip))
    .slice(0, 3);

  return (
    <BentoCard
      tilt
      maxTiltDeg={3}
      as="article"
      ariaLabel={label}
      className={`flex flex-col justify-between gap-4 p-6 sm:p-7 ${className}`.trim()}
    >
      <div className="space-y-2.5">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#14110F]/70">
          {label}
        </p>
        <p className="font-sans text-[15px] leading-relaxed text-[#14110F]">
          {value}
        </p>
      </div>

      {visibleChips.length > 0 && (
        <ul
          aria-label="Interests"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          {visibleChips.map((chip, index) => {
            if (isTodo(chip)) {
              return (
                <li
                  key={`${chip}-${index}`}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium ${TODO_DEV_OUTLINE_CLASS}`}
                >
                  <CircleDashed
                    className="h-3.5 w-3.5 shrink-0 text-[#14110F]/60"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>{chip}</span>
                </li>
              );
            }

            const Icon = getChipIcon(chip);
            return (
              <li
                key={`${chip}-${index}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C4] bg-[#FAF7F2] px-3 py-1 font-mono text-[11px] font-medium text-[#14110F]"
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0 text-[#FF6A13]"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>{chip}</span>
              </li>
            );
          })}
        </ul>
      )}
    </BentoCard>
  );
}

export default InterestsTile;
