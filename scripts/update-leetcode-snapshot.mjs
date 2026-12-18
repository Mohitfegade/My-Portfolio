import fs from "node:fs";
import path from "node:path";

const LEETCODE_ORIGIN = "https://leetcode.com";
const GRAPHQL_ENDPOINT = `${LEETCODE_ORIGIN}/graphql`;
const STATS_CONFIG_PATH = path.join(process.cwd(), "data", "stats.ts");
const SNAPSHOT_PATH = path.join(
  process.cwd(),
  "data",
  "leetcode-snapshot.json",
);
const MS_PER_DAY = 86_400_000;

const LEETCODE_PROFILE_QUERY = `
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

const LEETCODE_CONTEST_QUERY = `
  query PortfolioLeetcodeContest($username: String!) {
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
      topPercentage
    }
  }
`;

function isTodo(value) {
  if (typeof value !== "string") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^TODO(?:\b|:|$)/i.test(trimmed);
}

function stripCommentsPreservingStrings(source) {
  let out = "";
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (inSingle || inDouble || inTemplate) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) {
        out += next;
        i += 1;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === "`") inTemplate = false;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i += 1;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inTemplate = true;
    out += ch;
  }

  return out;
}

function extractPlatformBlock(source, platformId) {
  const clean = stripCommentsPreservingStrings(source);
  const panelsIdx = clean.indexOf("panels:");
  const searchArea = panelsIdx !== -1 ? clean.slice(panelsIdx) : clean;
  const idPattern = new RegExp(`(?:^|[\\s,{])id\\s*:\\s*["']${platformId}["']`);
  const match = idPattern.exec(searchArea);
  if (!match) return null;
  const matchIndex = (panelsIdx !== -1 ? panelsIdx : 0) + match.index;

  let start = -1;
  let depth = 0;
  for (let i = matchIndex; i >= 0; i -= 1) {
    const ch = clean[i];
    if (ch === "}") depth += 1;
    else if (ch === "{") {
      if (depth === 0) {
        start = i;
        break;
      }
      depth -= 1;
    }
  }
  if (start === -1) return null;

  let end = -1;
  depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  for (let i = start; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inSingle || inDouble || inTemplate) {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === "`") inTemplate = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inTemplate = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }

  return end === -1 ? null : clean.slice(start, end);
}

function extractStringField(block, fieldName) {
  if (!block) return "";
  const regex = new RegExp(
    `(?:^|[\\s,{])${fieldName}\\s*:\\s*(["'])((?:\\\\.|(?!\\1).)*)\\1`,
  );
  const match = regex.exec(block);
  return match ? match[2].trim() : "";
}

function readLeetcodeUsername() {
  if (!fs.existsSync(STATS_CONFIG_PATH)) return "";
  const raw = fs.readFileSync(STATS_CONFIG_PATH, "utf8");
  const block = extractPlatformBlock(raw, "leetcode");
  return extractStringField(block, "username");
}

function toNonNegativeInt(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function parseIsoDateMs(isoDate) {
  return Date.parse(`${isoDate}T00:00:00Z`);
}

function toMonToSunIndex(isoDate) {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 0;
  return (parsed.getUTCDay() + 6) % 7;
}

function normalizeBadgeIconUrl(icon) {
  const trimmed = typeof icon === "string" ? icon.trim() : "";
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return `${LEETCODE_ORIGIN}${trimmed}`;
  return trimmed;
}

function parseSubmissionCalendar(rawCalendar, nowDate) {
  const endDateStr = nowDate.toISOString().slice(0, 10);
  const startDate = new Date(
    Date.UTC(
      nowDate.getUTCFullYear() - 1,
      nowDate.getUTCMonth(),
      nowDate.getUTCDate(),
    ),
  );
  const startDateStr = startDate.toISOString().slice(0, 10);

  let parsedObject = null;
  if (typeof rawCalendar === "string") {
    const trimmed = rawCalendar.trim();
    if (trimmed) {
      try {
        const candidate = JSON.parse(trimmed);
        if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
          parsedObject = candidate;
        }
      } catch {
        parsedObject = null;
      }
    }
  } else if (rawCalendar && typeof rawCalendar === "object" && !Array.isArray(rawCalendar)) {
    parsedObject = rawCalendar;
  }

  const dayMap = new Map();
  if (parsedObject) {
    for (const [tsKey, rawCount] of Object.entries(parsedObject)) {
      const unixSeconds = Number(tsKey);
      const numericCount = Number(rawCount);
      if (!Number.isFinite(unixSeconds) || !Number.isFinite(numericCount)) continue;
      const dateObj = new Date(unixSeconds * 1000);
      if (Number.isNaN(dateObj.getTime())) continue;
      const dateStr = dateObj.toISOString().slice(0, 10);
      if (dateStr < startDateStr || dateStr > endDateStr) continue;
      const count = Math.max(0, Math.floor(numericCount));
      dayMap.set(dateStr, (dayMap.get(dateStr) ?? 0) + count);
    }
  }

  const days = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  return { dayMap, days, endDateStr };
}

function computeLongestStreak(days) {
  let longest = 0;
  let running = 0;
  let prevMs = null;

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
    if (running > longest) longest = running;
    prevMs = currMs;
  }

  return longest;
}

function computeTrailingStreak(dayMap, endDateStr) {
  const endMs = parseIsoDateMs(endDateStr);
  if (!Number.isFinite(endMs)) return 0;

  const todayCount = dayMap.get(endDateStr) ?? 0;
  let cursorMs = todayCount > 0 ? endMs : endMs - MS_PER_DAY;
  let streak = 0;

  while (true) {
    const key = new Date(cursorMs).toISOString().slice(0, 10);
    if ((dayMap.get(key) ?? 0) <= 0) break;
    streak += 1;
    cursorMs -= MS_PER_DAY;
  }

  return streak;
}

function buildDifficultyStatMap(entries) {
  const map = new Map();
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

function toDifficultyCounts(entries) {
  const counts = { all: 0, easy: 0, medium: 0, hard: 0 };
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

function deriveContest(raw) {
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

function deriveLeetcodeSnapshot(
  username,
  matchedUser,
  allQuestionsCount,
  userContestRanking,
  nowDate,
) {
  const { dayMap, days, endDateStr } = parseSubmissionCalendar(
    matchedUser.submissionCalendar,
    nowDate,
  );

  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  let countedActiveDays = 0;
  for (const day of days) {
    if (day.count > 0) countedActiveDays += 1;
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

  const solved = {
    all: acStats.get("all")?.count ?? 0,
    easy: acStats.get("easy")?.count ?? 0,
    medium: acStats.get("medium")?.count ?? 0,
    hard: acStats.get("hard")?.count ?? 0,
  };
  const submissionsByDifficulty = {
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

  const topicMap = new Map();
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
  const topicCounts = Array.from(topicMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const badges = [];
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
    profileUrl: `${LEETCODE_ORIGIN}/u/${username}/`,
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
    isSnapshot: true,
  };
}

async function postLeetcodeGraphQL(query, variables) {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (compatible; MSFPortfolio/1.0; +https://github.com/Mohitfegade)",
      Referer: LEETCODE_ORIGIN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`LeetCode GraphQL responded with status ${response.status}`);
  }

  return response.json();
}

async function main() {
  const username = readLeetcodeUsername();
  if (isTodo(username)) {
    console.log(
      "No valid LeetCode username configured in data/stats.ts; skipping snapshot refresh.",
    );
    return;
  }

  const [profileResult, contestResult] = await Promise.allSettled([
    postLeetcodeGraphQL(LEETCODE_PROFILE_QUERY, { username }),
    postLeetcodeGraphQL(LEETCODE_CONTEST_QUERY, { username }),
  ]);

  if (profileResult.status !== "fulfilled") {
    throw profileResult.reason instanceof Error
      ? profileResult.reason
      : new Error("LeetCode profile GraphQL request failed");
  }

  const profilePayload = profileResult.value;
  const matchedUser = profilePayload?.data?.matchedUser;
  if (!matchedUser) {
    throw new Error("LeetCode GraphQL response missing matchedUser data");
  }

  const userContestRanking =
    contestResult.status === "fulfilled"
      ? contestResult.value?.data?.userContestRanking ?? null
      : null;

  const snapshot = deriveLeetcodeSnapshot(
    username,
    matchedUser,
    profilePayload.data?.allQuestionsCount,
    userContestRanking,
    new Date(),
  );

  fs.writeFileSync(
    SNAPSHOT_PATH,
    `${JSON.stringify(snapshot, null, 2)}\n`,
    "utf8",
  );
  console.log(`Updated LeetCode snapshot for @${snapshot.username}.`);
}

main().catch((error) => {
  console.error(
    "Failed to refresh LeetCode snapshot:",
    error?.message || "Unknown error",
  );
  process.exit(1);
});
