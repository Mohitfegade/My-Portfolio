import fs from "node:fs";
import path from "node:path";

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const PLACEHOLDER_TOKEN = "PASTE_YOUR_TOKEN_HERE";
const SNAPSHOT_PATH = path.join(
  process.cwd(),
  "data",
  "github-snapshot.json",
);
const GITHUB_CONFIG_PATH = path.join(process.cwd(), "data", "github.ts");

const QUERY = `
  query PortfolioGithubOverview(
    $login: String!
    $y0From: DateTime!
    $y0To: DateTime!
    $y1From: DateTime!
    $y1To: DateTime!
    $y2From: DateTime!
    $y2To: DateTime!
    $historySince: GitTimestamp!
  ) {
    user(login: $login) {
      login
      name
      avatarUrl
      url
      createdAt
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      y0: contributionsCollection(from: $y0From, to: $y0To) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      y1: contributionsCollection(from: $y1From, to: $y1To) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      y2: contributionsCollection(from: $y2From, to: $y2To) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      repositories(
        first: 30
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          description
          url
          stargazerCount
          forkCount
          updatedAt
          isFork
          isArchived
          primaryLanguage {
            name
            color
          }
          defaultBranchRef {
            target {
              ... on Commit {
                history(since: $historySince, first: 100) {
                  nodes {
                    committedDate
                    author {
                      user {
                        login
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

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
];

function formatMonthYear(iso) {
  const [y, m] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  if (!y || !Number.isFinite(idx) || idx < 0 || idx > 11) return "";
  return `${MONTH_SHORT[idx]} ${y}`;
}

function readConfigFromFile() {
  const fallback = {
    username: "Mohitfegade",
    INCLUDE_PRIVATE: false,
    pinnedRepos: [],
    categories: [],
  };
  if (!fs.existsSync(GITHUB_CONFIG_PATH)) return fallback;

  const raw = fs.readFileSync(GITHUB_CONFIG_PATH, "utf8");
  const usernameMatch = raw.match(/username:\s*["']([^"']+)["']/);
  const includePrivateMatch = raw.match(/INCLUDE_PRIVATE:\s*(true|false)/);
  const pinnedMatch = raw.match(/pinnedRepos:\s*\[([^\]]*)\]/);

  const pinnedRepos = pinnedMatch
    ? Array.from(pinnedMatch[1].matchAll(/["']([^"']+)["']/g)).map((m) => m[1])
    : [];

  return {
    username: usernameMatch?.[1] || fallback.username,
    INCLUDE_PRIVATE: includePrivateMatch?.[1] === "true",
    pinnedRepos,
    categories: [],
  };
}

function toMonToSunIndex(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 0;
  return (d.getUTCDay() + 6) % 7;
}

function computeStreaks(days) {
  if (!days.length) return { longestStreak: 0, currentStreak: 0 };
  let longestStreak = 0;
  let running = 0;
  for (const day of days) {
    if (day.count > 0) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }
  let cursor = days.length - 1;
  if (days[cursor].count === 0 && cursor > 0) cursor -= 1;
  let currentStreak = 0;
  while (cursor >= 0 && days[cursor].count > 0) {
    currentStreak += 1;
    cursor -= 1;
  }
  return { longestStreak, currentStreak };
}

function collectCalendarDays(collections) {
  const dayMap = new Map();
  for (const col of collections) {
    const weeks = col?.contributionCalendar?.weeks ?? [];
    for (const week of weeks) {
      for (const day of week.contributionDays ?? []) {
        if (day?.date && Number.isFinite(day.contributionCount)) {
          dayMap.set(
            day.date,
            Math.max(dayMap.get(day.date) ?? 0, Math.max(0, day.contributionCount)),
          );
        }
      }
    }
  }
  return dayMap;
}

function deriveSnapshot(user, config, fetchedAt) {
  const dayMap = collectCalendarDays([
    user.y0,
    user.y1,
    user.y2,
    user.contributionsCollection,
  ]);
  const days = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const trailingDays = Array.from(
    collectCalendarDays([user.contributionsCollection]).entries(),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  let activeDays = 0;
  for (const day of days) {
    if (day.count > 0) activeDays += 1;
    weekdayTotals[toMonToSunIndex(day.date)] += day.count;
  }

  const activeMonths = new Set();
  for (const day of trailingDays) {
    if (day.count > 0) activeMonths.add(day.date.slice(0, 7));
  }

  const { longestStreak, currentStreak } = computeStreaks(days);

  const rawRepos = (user.repositories?.nodes ?? []).filter(
    (repo) => Boolean(repo?.name) && !repo.isFork && !repo.isArchived,
  );

  let stars = 0;
  const languageCounts = new Map();
  for (const repo of rawRepos) {
    stars += Math.max(0, repo.stargazerCount ?? 0);
    const lang = repo.primaryLanguage?.name?.trim();
    if (lang) {
      const prev = languageCounts.get(lang);
      languageCounts.set(lang, {
        color: repo.primaryLanguage?.color || prev?.color || "#8C867E",
        count: (prev?.count ?? 0) + 1,
      });
    }
  }

  const totalLangRepos = Array.from(languageCounts.values()).reduce(
    (sum, item) => sum + item.count,
    0,
  );
  const languages =
    totalLangRepos > 0
      ? Array.from(languageCounts.entries())
          .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
          .slice(0, 5)
          .map(([name, info]) => ({
            name,
            color: info.color,
            share: Number((info.count / totalLangRepos).toFixed(4)),
          }))
      : [];

  const categoryMeta = new Map();
  const repoToCategory = new Map();
  for (const lang of languages) {
    categoryMeta.set(lang.name, {
      name: lang.name,
      subtitle: "Repositories & commits",
      color: lang.color,
    });
  }
  for (const repo of rawRepos) {
    const langName = repo.primaryLanguage?.name?.trim();
    if (langName && categoryMeta.has(langName)) {
      repoToCategory.set(repo.name.toLowerCase(), langName);
    }
  }

  const usernameLower = (user.login || config.username).toLowerCase();
  const commitsByDateCat = new Map();
  for (const repo of rawRepos) {
    const cat = repoToCategory.get(repo.name.toLowerCase());
    if (!cat) continue;
    for (const node of repo.defaultBranchRef?.target?.history?.nodes ?? []) {
      if (!node?.committedDate) continue;
      const authorLogin = node.author?.user?.login?.toLowerCase();
      if (authorLogin && authorLogin !== usernameLower) continue;
      const dayKey = node.committedDate.slice(0, 10);
      let m = commitsByDateCat.get(dayKey);
      if (!m) {
        m = new Map();
        commitsByDateCat.set(dayKey, m);
      }
      m.set(cat, (m.get(cat) ?? 0) + 1);
    }
  }

  const catTotalsMap = new Map();
  for (const meta of categoryMeta.values()) {
    catTotalsMap.set(meta.name, { ...meta, count: 0 });
  }

  const dayCategories = [];
  for (const day of days) {
    if (day.count <= 0) continue;
    let chosen = {
      name: "Issues & reviews",
      subtitle: "Pull requests, issues & discussions",
      color: "#FF6A13",
    };
    const m = commitsByDateCat.get(day.date);
    if (m && m.size > 0) {
      let best = -1;
      for (const [k, v] of m.entries()) {
        if (v > best && categoryMeta.has(k)) {
          best = v;
          chosen = categoryMeta.get(k);
        }
      }
    }
    dayCategories.push({
      date: day.date,
      count: day.count,
      category: chosen.name,
      color: chosen.color,
    });
    const entry = catTotalsMap.get(chosen.name) ?? { ...chosen, count: 0 };
    entry.count += day.count;
    catTotalsMap.set(chosen.name, entry);
  }

  const categoryTotals = Array.from(catTotalsMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );

  const repos = rawRepos.slice(0, 6).map((repo) => ({
    name: repo.name,
    description: repo.description?.trim() ?? "",
    url: repo.url,
    language: repo.primaryLanguage?.name?.trim() ?? "",
    languageColor: repo.primaryLanguage?.color || "#8C867E",
    stars: Math.max(0, repo.stargazerCount ?? 0),
    forks: Math.max(0, repo.forkCount ?? 0),
    updatedAt: repo.updatedAt,
  }));

  const yearlyCols = [user.y0, user.y1, user.y2].filter(Boolean);
  const statCols = yearlyCols.length ? yearlyCols : [user.contributionsCollection];
  let commits = 0;
  let pullRequests = 0;
  let issues = 0;
  let pub = 0;
  let priv = 0;

  for (const col of statCols) {
    const c = Math.max(0, col.totalCommitContributions ?? 0);
    const pr = Math.max(0, col.totalPullRequestContributions ?? 0);
    const i = Math.max(0, col.totalIssueContributions ?? 0);
    const rev = Math.max(0, col.totalPullRequestReviewContributions ?? 0);
    const rest = Math.max(0, col.restrictedContributionsCount ?? 0);
    const cal = col.contributionCalendar?.totalContributions ?? 0;
    commits += c;
    pullRequests += pr;
    issues += i;
    priv += rest;
    pub += Math.max(c + pr + i + rev, Math.max(0, cal - rest));
  }

  const firstDay = dayCategories[0]?.date ?? days[0]?.date ?? user.createdAt;
  const lastDay =
    dayCategories[dayCategories.length - 1]?.date ??
    days[days.length - 1]?.date ??
    fetchedAt;

  return {
    username: user.login || config.username,
    displayName: user.name?.trim() || user.login || config.username,
    avatarUrl: user.avatarUrl || "",
    profileUrl: user.url || `https://github.com/${config.username}`,
    joinedAt: user.createdAt || "",
    joinedYear: new Date(user.createdAt).getUTCFullYear() || 0,
    fetchedAt,
    range: { from: formatMonthYear(firstDay), to: formatMonthYear(lastDay) },
    monthsActive: `${Math.min(12, activeMonths.size)} of 12`,
    isSnapshot: true,
    totals: {
      contributions: config.INCLUDE_PRIVATE ? pub + priv : pub,
      commits,
      pullRequests,
      issues,
      publicRepos: Math.max(rawRepos.length, user.repositories?.totalCount ?? 0),
      stars,
    },
    days,
    dayCategories,
    categoryTotals,
    weekdayTotals,
    activeDays,
    longestStreak,
    currentStreak,
    repos,
    languages,
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token || token === PLACEHOLDER_TOKEN) {
    console.log("No valid GITHUB_TOKEN provided; skipping snapshot refresh.");
    return;
  }

  const config = readConfigFromFile();
  const now = new Date();
  const currentYear = now.getUTCFullYear();

  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "msf-portfolio-snapshot",
    },
    body: JSON.stringify({
      query: QUERY,
      variables: {
        login: config.username,
        y0From: `${currentYear - 2}-01-01T00:00:00Z`,
        y0To: `${currentYear - 2}-12-31T23:59:59Z`,
        y1From: `${currentYear - 1}-01-01T00:00:00Z`,
        y1To: `${currentYear - 1}-12-31T23:59:59Z`,
        y2From: `${currentYear}-01-01T00:00:00Z`,
        y2To: now.toISOString(),
        historySince: `${currentYear - 2}-01-01T00:00:00Z`,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL responded with status ${response.status}`);
  }

  const payload = await response.json();
  const user = payload?.data?.user;
  if (!user || !user.contributionsCollection?.contributionCalendar) {
    throw new Error("GitHub GraphQL response missing user contribution data");
  }

  const snapshot = deriveSnapshot(user, config, now.toISOString());
  fs.writeFileSync(
    SNAPSHOT_PATH,
    `${JSON.stringify(snapshot, null, 2)}\n`,
    "utf8",
  );
  console.log(`Updated GitHub snapshot for @${snapshot.username}.`);
}

main().catch((error) => {
  console.error("Failed to refresh GitHub snapshot:", error?.message || "Unknown error");
  process.exit(1);
});
