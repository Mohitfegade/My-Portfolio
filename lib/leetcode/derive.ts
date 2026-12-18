import type { LeetcodeManualStats } from "@/data/leetcode";
import { isTodo } from "@/lib/todo";
import type {
  LeetcodeBadge,
  LeetcodeContest,
  LeetcodeData,
  LeetcodeDay,
  LeetcodeDifficultyCounts,
  LeetcodeTopicCount,
} from "./types";

export interface RawLeetcodeSubmissionStat {
  difficulty?: string | null;
  count?: number | null;
  submissions?: number | null;
}

export interface RawLeetcodeBadge {
  displayName?: string | null;
  icon?: string | null;
}

export interface RawLeetcodeUserCalendar {
  streak?: number | null;
  totalActiveDays?: number | null;
}

export interface RawLeetcodeTagCount {
  tagName?: string | null;
  problemsSolved?: number | null;
}

export interface RawLeetcodeMatchedUser {
  profile?: {
    ranking?: number | null;
    userAvatar?: string | null;
    realName?: string | null;
  } | null;
  submitStats?: {
    acSubmissionNum?: ReadonlyArray<RawLeetcodeSubmissionStat | null> | null;
    totalSubmissionNum?: ReadonlyArray<RawLeetcodeSubmissionStat | null> | null;
  } | null;
  submissionCalendar?: string | Record<string, unknown> | null;
  badges?: ReadonlyArray<RawLeetcodeBadge | null> | null;
  userCalendar?: RawLeetcodeUserCalendar | null;
  tagProblemCounts?: {
    advanced?: ReadonlyArray<RawLeetcodeTagCount | null> | null;
    intermediate?: ReadonlyArray<RawLeetcodeTagCount | null> | null;
    fundamental?: ReadonlyArray<RawLeetcodeTagCount | null> | null;
  } | null;
}

export interface RawLeetcodeQuestionCount {
  difficulty?: string | null;
  count?: number | null;
}

export interface RawLeetcodeContestRanking {
  rating?: number | null;
  globalRanking?: number | null;
  attendedContestsCount?: number | null;
  topPercentage?: number | null;
}

const LEETCODE_ORIGIN = "https://leetcode.com";
const MS_PER_DAY = 86_400_000;

function toNonNegativeInt(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
}

function parseIsoDateMs(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`);
}

function toMonToSunIndex(isoDate: string): number {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 0;
  return (parsed.getUTCDay() + 6) % 7;
}

export function buildLeetcodeProfileUrl(username: string): string {
  return `${LEETCODE_ORIGIN}/u/${username}/`;
}

export function normalizeBadgeIconUrl(icon: string | null | undefined): string {
  const trimmed = icon?.trim() ?? "";
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) {
    return `${LEETCODE_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

function resolveNowDate(nowIso: string): Date {
  const parsed = new Date(nowIso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function parseSubmissionCalendar(
  rawCalendar: string | Record<string, unknown> | null | undefined,
  nowDate: Date,
): { dayMap: Map<string, number>; days: LeetcodeDay[]; endDateStr: string } {
  const endDateStr = nowDate.toISOString().slice(0, 10);
  const startDate = new Date(
    Date.UTC(
      nowDate.getUTCFullYear() - 1,
      nowDate.getUTCMonth(),
      nowDate.getUTCDate(),
    ),
  );
  const startDateStr = startDate.toISOString().slice(0, 10);

  let parsedObject: Record<string, unknown> | null = null;
  if (typeof rawCalendar === "string") {
    const trimmed = rawCalendar.trim();
    if (trimmed) {
      try {
        const candidate: unknown = JSON.parse(trimmed);
        if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
          parsedObject = candidate as Record<string, unknown>;
        }
      } catch {
        parsedObject = null;
      }
    }
  } else if (
    rawCalendar &&
    typeof rawCalendar === "object" &&
    !Array.isArray(rawCalendar)
  ) {
    parsedObject = rawCalendar;
  }

  const dayMap = new Map<string, number>();
  if (parsedObject) {
    for (const [tsKey, rawCount] of Object.entries(parsedObject)) {
      const unixSeconds = Number(tsKey);
      const numericCount = Number(rawCount);
      if (!Number.isFinite(unixSeconds) || !Number.isFinite(numericCount)) {
        continue;
      }
      const dateObj = new Date(unixSeconds * 1000);
      if (Number.isNaN(dateObj.getTime())) {
        continue;
      }
      const dateStr = dateObj.toISOString().slice(0, 10);
      if (dateStr < startDateStr || dateStr > endDateStr) {
        continue;
      }
      const count = Math.max(0, Math.floor(numericCount));
      dayMap.set(dateStr, (dayMap.get(dateStr) ?? 0) + count);
    }
  }

  const days: LeetcodeDay[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  return { dayMap, days, endDateStr };
}

function computeLongestStreak(days: readonly LeetcodeDay[]): number {
  let longest = 0;
  let running = 0;
  let prevMs: number | null = null;

  for (const day of days) {
    if (day.count <= 0) {
      running = 0;
      prevMs = null;
      continue;
    }
    const currMs = parseIsoDateMs(day.date);
    if (prevMs !== null && currMs - prevMs === MS_PER_DAY) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longest) {
      longest = running;
    }
    prevMs = currMs;
  }

  return longest;
}

function computeTrailingStreak(
  dayMap: ReadonlyMap<string, number>,
  endDateStr: string,
): number {
  const endMs = parseIsoDateMs(endDateStr);
  if (!Number.isFinite(endMs)) return 0;

  const todayCount = dayMap.get(endDateStr) ?? 0;
  let cursorMs = todayCount > 0 ? endMs : endMs - MS_PER_DAY;
  let streak = 0;

  while (true) {
    const key = new Date(cursorMs).toISOString().slice(0, 10);
    if ((dayMap.get(key) ?? 0) <= 0) {
      break;
    }
    streak += 1;
    cursorMs -= MS_PER_DAY;
  }

  return streak;
}

function buildDifficultyStatMap(
  entries: ReadonlyArray<RawLeetcodeSubmissionStat | null> | null | undefined,
): Map<string, { count: number; submissions: number }> {
  const map = new Map<string, { count: number; submissions: number }>();
  for (const entry of entries ?? []) {
    const diff = entry?.difficulty?.trim().toLowerCase();
    if (!diff) continue;
    map.set(diff, {
      count: toNonNegativeInt(entry?.count),
      submissions: toNonNegativeInt(entry?.submissions),
    });
  }
  return map;
}

function toDifficultyCounts(
  entries: ReadonlyArray<{ difficulty?: string | null; count?: number | null } | null> | null | undefined,
): LeetcodeDifficultyCounts {
  const counts: LeetcodeDifficultyCounts = { all: 0, easy: 0, medium: 0, hard: 0 };
  for (const entry of entries ?? []) {
    const diff = entry?.difficulty?.trim().toLowerCase();
    const count = toNonNegativeInt(entry?.count);
    if (diff === "all") counts.all = count;
    else if (diff === "easy") counts.easy = count;
    else if (diff === "medium") counts.medium = count;
    else if (diff === "hard") counts.hard = count;
  }
  return counts;
}

function deriveContest(
  raw: RawLeetcodeContestRanking | null | undefined,
): LeetcodeContest | undefined {
  if (!raw || typeof raw.rating !== "number" || !Number.isFinite(raw.rating)) {
    return undefined;
  }
  const attended = toNonNegativeInt(raw.attendedContestsCount);
  if (attended <= 0 && raw.rating <= 0) {
    return undefined;
  }
  return {
    rating: raw.rating,
    globalRanking: toNonNegativeInt(raw.globalRanking),
    attendedContestsCount: attended,
    topPercentage:
      typeof raw.topPercentage === "number" && Number.isFinite(raw.topPercentage)
        ? Math.max(0, raw.topPercentage)
        : 0,
  };
}

/**
 * Transforms LeetCode GraphQL responses into normalized LeetcodeData.
 */
export function deriveLeetcodeData(
  username: string,
  matchedUser: RawLeetcodeMatchedUser,
  allQuestionsCount?: ReadonlyArray<RawLeetcodeQuestionCount | null> | null,
  userContestRanking?: RawLeetcodeContestRanking | null,
  nowIso: string = new Date().toISOString(),
  isSnapshot = false,
): LeetcodeData {
  const nowDate = resolveNowDate(nowIso);
  const { dayMap, days, endDateStr } = parseSubmissionCalendar(
    matchedUser.submissionCalendar,
    nowDate,
  );

  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  let countedActiveDays = 0;
  for (const day of days) {
    if (day.count > 0) {
      countedActiveDays += 1;
    }
    weekdayTotals[toMonToSunIndex(day.date)] += day.count;
  }

  const longestStreak = computeLongestStreak(days);
  const currentStreak =
    typeof matchedUser.userCalendar?.streak === "number" &&
    Number.isFinite(matchedUser.userCalendar.streak)
      ? Math.max(0, Math.floor(matchedUser.userCalendar.streak))
      : computeTrailingStreak(dayMap, endDateStr);

  const activeDays =
    typeof matchedUser.userCalendar?.totalActiveDays === "number" &&
    Number.isFinite(matchedUser.userCalendar.totalActiveDays)
      ? Math.max(0, Math.floor(matchedUser.userCalendar.totalActiveDays))
      : countedActiveDays;

  const acStats = buildDifficultyStatMap(matchedUser.submitStats?.acSubmissionNum);
  const totalStats = buildDifficultyStatMap(matchedUser.submitStats?.totalSubmissionNum);

  const solved: LeetcodeDifficultyCounts = {
    all: acStats.get("all")?.count ?? 0,
    easy: acStats.get("easy")?.count ?? 0,
    medium: acStats.get("medium")?.count ?? 0,
    hard: acStats.get("hard")?.count ?? 0,
  };
  const submissionsByDifficulty: LeetcodeDifficultyCounts = {
    all: totalStats.get("all")?.submissions ?? 0,
    easy: totalStats.get("easy")?.submissions ?? 0,
    medium: totalStats.get("medium")?.submissions ?? 0,
    hard: totalStats.get("hard")?.submissions ?? 0,
  };
  const totals = toDifficultyCounts(allQuestionsCount);

  const acAllSubmissions = acStats.get("all")?.submissions ?? 0;
  const totalSubmissions = totalStats.get("all")?.submissions ?? 0;
  const acceptanceRate =
    totalSubmissions > 0
      ? Number(((acAllSubmissions / totalSubmissions) * 100).toFixed(1))
      : 0;

  const topicMap = new Map<string, number>();
  const tagGroups = [
    matchedUser.tagProblemCounts?.fundamental,
    matchedUser.tagProblemCounts?.intermediate,
    matchedUser.tagProblemCounts?.advanced,
  ];
  for (const group of tagGroups) {
    for (const item of group ?? []) {
      const name = item?.tagName?.trim() ?? "";
      const count = toNonNegativeInt(item?.problemsSolved);
      if (!name || count <= 0) continue;
      topicMap.set(name, Math.max(topicMap.get(name) ?? 0, count));
    }
  }
  const topicCounts: LeetcodeTopicCount[] = Array.from(topicMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const badges: LeetcodeBadge[] = [];
  for (const badge of matchedUser.badges ?? []) {
    const name = badge?.displayName?.trim() ?? "";
    const iconUrl = normalizeBadgeIconUrl(badge?.icon);
    if (name || iconUrl) {
      badges.push({ name, iconUrl });
    }
  }

  const contest = deriveContest(userContestRanking);

  return {
    username,
    profileUrl: buildLeetcodeProfileUrl(username),
    avatarUrl: matchedUser.profile?.userAvatar?.trim() ?? "",
    ranking: toNonNegativeInt(matchedUser.profile?.ranking),
    solved,
    submissionsByDifficulty,
    totals,
    acceptanceRate,
    totalSubmissions,
    days,
    activeDays,
    currentStreak,
    longestStreak,
    weekdayTotals,
    badges,
    ...(topicCounts.length > 0 ? { topicCounts } : {}),
    ...(contest ? { contest } : {}),
    fetchedAt: nowDate.toISOString(),
    isSnapshot,
  };
}

function readManualNumber(value: number | "TODO"): number | null {
  if (isTodo(value)) return null;
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

/**
 * Converts manual fallback stats into LeetcodeData when at least one numeric field is filled.
 */
export function deriveManualLeetcodeData(
  username: string,
  manual: LeetcodeManualStats,
  nowIso: string = new Date().toISOString(),
): LeetcodeData | null {
  const ranking = readManualNumber(manual.ranking);
  const solvedAll = readManualNumber(manual.solvedAll);
  const solvedEasy = readManualNumber(manual.solvedEasy);
  const solvedMedium = readManualNumber(manual.solvedMedium);
  const solvedHard = readManualNumber(manual.solvedHard);
  const acceptanceRate = readManualNumber(manual.acceptanceRate);
  const contestRating = readManualNumber(manual.contestRating);
  const currentStreak = readManualNumber(manual.currentStreak);
  const activeDays = readManualNumber(manual.activeDays);

  const hasAnyValue = [
    ranking,
    solvedAll,
    solvedEasy,
    solvedMedium,
    solvedHard,
    acceptanceRate,
    contestRating,
    currentStreak,
    activeDays,
  ].some((val) => val !== null);

  if (!hasAnyValue) {
    return null;
  }

  const fetchedAt = resolveNowDate(nowIso).toISOString();

  return {
    username,
    profileUrl: buildLeetcodeProfileUrl(username),
    avatarUrl: "",
    ranking: ranking !== null ? Math.max(0, Math.floor(ranking)) : 0,
    solved: {
      all: solvedAll !== null ? Math.max(0, Math.floor(solvedAll)) : 0,
      easy: solvedEasy !== null ? Math.max(0, Math.floor(solvedEasy)) : 0,
      medium: solvedMedium !== null ? Math.max(0, Math.floor(solvedMedium)) : 0,
      hard: solvedHard !== null ? Math.max(0, Math.floor(solvedHard)) : 0,
    },
    totals: { all: 0, easy: 0, medium: 0, hard: 0 },
    acceptanceRate:
      acceptanceRate !== null ? Number(Math.max(0, acceptanceRate).toFixed(1)) : 0,
    totalSubmissions: 0,
    days: [],
    activeDays: activeDays !== null ? Math.max(0, Math.floor(activeDays)) : 0,
    currentStreak:
      currentStreak !== null ? Math.max(0, Math.floor(currentStreak)) : 0,
    longestStreak: 0,
    weekdayTotals: [0, 0, 0, 0, 0, 0, 0],
    badges: [],
    ...(contestRating !== null
      ? {
          contest: {
            rating: contestRating,
            globalRanking: 0,
            attendedContestsCount: 0,
            topPercentage: 0,
          },
        }
      : {}),
    fetchedAt,
    isSnapshot: true,
  };
}
