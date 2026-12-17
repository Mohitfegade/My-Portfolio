import { createElement } from "react";
import type { PanelModel, StatCell } from "@/lib/activity/types";
import { buildRing } from "@/lib/activity/ring";
import type { LeetcodeData } from "@/lib/leetcode/types";
import { LeetcodeBadges, LeetcodeRow } from "@/components/leetcode";
import { WeekdayBars } from "@/components/WeekdayBars";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DIFFICULTIES = [
  { key: "easy", label: "Easy", color: "#2FA866" },
  { key: "medium", label: "Medium", color: "#E8A317" },
  { key: "hard", label: "Hard", color: "#D64B3C" },
] as const;

function formatMonthYear(iso: string): string {
  if (!iso) return "";
  const [y, m] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  if (!y || !Number.isFinite(idx) || idx < 0 || idx > 11) return "";
  return `${MONTH_SHORT[idx]} ${y}`;
}

function formatDayMonthYear(iso: string): string {
  if (!iso || iso.startsWith("1970-01-01")) {
    return "Not synced yet";
  }
  const [y, m, d] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  const day = Number(d);
  if (
    !y ||
    !Number.isFinite(idx) ||
    idx < 0 ||
    idx > 11 ||
    !Number.isFinite(day)
  ) {
    return "Not synced yet";
  }
  return `${day} ${MONTH_SHORT[idx]} ${y}`;
}

function formatDaysRange(days: LeetcodeData["days"]): string {
  if (days.length === 0) return "";
  const sortedDates = days
    .map((day) => day.date)
    .filter((date): date is string => typeof date === "string" && date.length >= 7)
    .sort((a, b) => a.localeCompare(b));

  if (sortedDates.length === 0) return "";
  const from = formatMonthYear(sortedDates[0]);
  const to = formatMonthYear(sortedDates[sortedDates.length - 1]);
  if (!from || !to) return "";
  return `${from} to ${to}`;
}

function getDifficultyTotal(
  data: LeetcodeData,
  key: (typeof DIFFICULTIES)[number]["key"],
): number {
  const record = data as unknown as Record<string, unknown>;
  for (const containerKey of [
    "totalQuestions",
    "totals",
    "total",
    "allQuestions",
    "questionCounts",
    "difficultyTotals",
  ]) {
    const container = record[containerKey];
    if (container && typeof container === "object") {
      const value = (container as Record<string, unknown>)[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
    }
  }
  return 0;
}

export function buildLeetcodeModel(data: LeetcodeData): PanelModel {
  const isEmpty =
    data.isSnapshot &&
    data.solved.all === 0 &&
    data.days.length === 0 &&
    data.ranking === 0;

  const status: PanelModel["status"] = isEmpty
    ? "empty"
    : data.isSnapshot
      ? "snapshot"
      : "live";

  const formattedDate = formatDayMonthYear(data.fetchedAt);

  const stats: StatCell[] = [
    {
      id: "solved",
      label: "Problems solved",
      format: "int",
      value: data.solved.all,
      text: data.solved.all.toLocaleString("en-US"),
    },
    {
      id: "acceptance",
      label: "Acceptance rate",
      format: "percent",
      value: data.acceptanceRate,
      text: `${Number(data.acceptanceRate.toFixed(1))}%`,
    },
    data.ranking > 0
      ? {
          id: "ranking",
          label: "Global ranking",
          format: "int",
          value: data.ranking,
          text: data.ranking.toLocaleString("en-US"),
        }
      : {
          id: "ranking",
          label: "Global ranking",
          format: "text",
          value: null,
          text: "—",
        },
  ];

  if (data.contest && data.contest.attendedContestsCount > 0) {
    const rating = Math.round(data.contest.rating);
    stats.push({
      id: "contest",
      label: "Contest rating",
      format: "int",
      value: rating,
      text: rating.toLocaleString("en-US"),
    });
  }

  stats.push(
    {
      id: "streak",
      label: "Current streak",
      format: "int",
      value: data.currentStreak,
      text: data.currentStreak.toLocaleString("en-US"),
    },
    {
      id: "active-days",
      label: "Active days",
      format: "int",
      value: data.activeDays,
      text: data.activeDays.toLocaleString("en-US"),
    },
  );

  return {
    id: "leetcode",
    label: "LeetCode",
    accent: "#FFA116",
    iconKey: "leetcode",
    status,
    header: {
      identity: `@${data.username}`,
      since:
        data.ranking > 0
          ? `${data.ranking.toLocaleString("en-US")} global rank`
          : "LeetCode profile",
      caption: "The rhythm: every tick is a day I solved",
      range: formatDaysRange(data.days),
      profileUrl: data.profileUrl,
    },
    avatar: {
      src: data.avatarUrl || null,
      alt: `${data.username}'s LeetCode avatar`,
    },
    leftExtra:
      data.badges.length > 0
        ? createElement(LeetcodeBadges, { badges: data.badges })
        : undefined,
    ring: buildRing(data.days, () => "#FF6A13", true, {
      centerValue: data.activeDays,
      centerLabel: "days of work",
      unitLabel: "submissions",
      referenceIso: data.fetchedAt,
    }),
    rows: DIFFICULTIES.map((diff) => ({
      id: `leetcode-${diff.key}`,
      node: createElement(LeetcodeRow, {
        label: diff.label,
        color: diff.color,
        solved: data.solved[diff.key],
        total: getDifficultyTotal(data, diff.key),
      }),
    })),
    rightExtra: createElement(WeekdayBars, {
      weekdayTotals: data.weekdayTotals,
    }),
    stats,
    footnote: `From LeetCode's public profile data (unofficial source). ${formattedDate}.`,
  };
}

export default buildLeetcodeModel;
