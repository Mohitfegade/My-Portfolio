import { manualStats } from "@/data/leetcode";
import snapshotData from "@/data/leetcode-snapshot.json";
import { isTodo } from "@/lib/todo";
import {
  buildLeetcodeProfileUrl,
  deriveLeetcodeData,
  deriveManualLeetcodeData,
  type RawLeetcodeContestRanking,
  type RawLeetcodeMatchedUser,
  type RawLeetcodeQuestionCount,
} from "./derive";
import type { LeetcodeData } from "./types";

const LEETCODE_GRAPHQL_ENDPOINT = "https://leetcode.com/graphql";
const REVALIDATE_SECONDS = 21600; // 6 hours
const REQUEST_HEADERS = {
  "Content-Type": "application/json",
  "User-Agent":
    "Mozilla/5.0 (compatible; MSFPortfolio/1.0; +https://github.com/Mohitfegade)",
  Referer: "https://leetcode.com",
} as const;

export const LEETCODE_PROFILE_QUERY = `
  query PortfolioLeetcodeProfile($username: String!) {
    matchedUser(username: $username) {
      profile {
        ranking
        userAvatar
        realName
      }
      submitStats {
        acSubmissionNum {
          difficulty
          count
          submissions
        }
        totalSubmissionNum {
          difficulty
          count
          submissions
        }
      }
      submissionCalendar
      badges {
        displayName
        icon
      }
      userCalendar {
        streak
        totalActiveDays
      }
      tagProblemCounts {
        advanced {
          tagName
          problemsSolved
        }
        intermediate {
          tagName
          problemsSolved
        }
        fundamental {
          tagName
          problemsSolved
        }
      }
    }
    allQuestionsCount {
      difficulty
      count
    }
  }
`;

export const LEETCODE_CONTEST_QUERY = `
  query PortfolioLeetcodeContest($username: String!) {
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
      topPercentage
    }
  }
`;

interface GraphQLResponse<T> {
  data?: T | null;
  errors?: unknown[];
}

interface ProfileQueryData {
  matchedUser?: RawLeetcodeMatchedUser | null;
  allQuestionsCount?: ReadonlyArray<RawLeetcodeQuestionCount | null> | null;
}

interface ContestQueryData {
  userContestRanking?: RawLeetcodeContestRanking | null;
}

function getNormalizedSnapshot(fallbackUsername?: string): LeetcodeData {
  const base = snapshotData as LeetcodeData;
  const username = fallbackUsername || base.username;
  return {
    ...base,
    username,
    profileUrl:
      fallbackUsername && fallbackUsername !== base.username
        ? buildLeetcodeProfileUrl(fallbackUsername)
        : base.profileUrl || buildLeetcodeProfileUrl(username),
    weekdayTotals:
      Array.isArray(base.weekdayTotals) && base.weekdayTotals.length === 7
        ? base.weekdayTotals
        : [0, 0, 0, 0, 0, 0, 0],
    days: Array.isArray(base.days) ? base.days : [],
    badges: Array.isArray(base.badges) ? base.badges : [],
    isSnapshot: true,
  };
}

function hasRealSnapshotData(data: LeetcodeData): boolean {
  return data.days.length > 0 || (data.solved?.all ?? 0) > 0;
}

function resolveFallback(username: string, nowIso: string): LeetcodeData {
  const snapshot = getNormalizedSnapshot();
  if (hasRealSnapshotData(snapshot)) {
    return snapshot;
  }

  const cleanUsername = username.trim();
  const targetUsername =
    cleanUsername && !isTodo(cleanUsername) ? cleanUsername : snapshot.username;

  const manual = deriveManualLeetcodeData(targetUsername, manualStats, nowIso);
  if (manual) {
    return manual;
  }

  return getNormalizedSnapshot(targetUsername);
}

async function postLeetcodeGraphQL<T>(
  query: string,
  variables: Record<string, string>,
): Promise<GraphQLResponse<T> | null> {
  const response = await fetch(LEETCODE_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: REQUEST_HEADERS,
    body: JSON.stringify({ query, variables }),
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as GraphQLResponse<T>;
}

/**
 * Server-only loader for LeetCode stats with snapshot and manual fallbacks.
 */
export async function getLeetcodeData(username: string): Promise<LeetcodeData> {
  const nowIso = new Date().toISOString();
  const cleanUsername = typeof username === "string" ? username.trim() : "";

  if (!cleanUsername || isTodo(cleanUsername)) {
    return getNormalizedSnapshot();
  }

  try {
    const [profileResult, contestResult] = await Promise.allSettled([
      postLeetcodeGraphQL<ProfileQueryData>(LEETCODE_PROFILE_QUERY, {
        username: cleanUsername,
      }),
      postLeetcodeGraphQL<ContestQueryData>(LEETCODE_CONTEST_QUERY, {
        username: cleanUsername,
      }),
    ]);

    if (profileResult.status !== "fulfilled" || !profileResult.value) {
      return resolveFallback(cleanUsername, nowIso);
    }

    const matchedUser = profileResult.value.data?.matchedUser;
    if (!matchedUser) {
      return resolveFallback(cleanUsername, nowIso);
    }

    const userContestRanking =
      contestResult.status === "fulfilled"
        ? contestResult.value?.data?.userContestRanking ?? null
        : null;

    return deriveLeetcodeData(
      cleanUsername,
      matchedUser,
      profileResult.value.data?.allQuestionsCount,
      userContestRanking,
      nowIso,
      false,
    );
  } catch {
    return resolveFallback(cleanUsername, nowIso);
  }
}

export default getLeetcodeData;
