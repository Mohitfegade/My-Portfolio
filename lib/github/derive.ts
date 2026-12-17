import type { GithubConfig } from "@/data/github";
import { isTodo } from "@/lib/todo";
import type {
  GithubCategoryTotal,
  GithubData,
  GithubDay,
  GithubDayCategory,
  GithubLanguage,
  GithubRepo,
} from "./types";

export interface RawContributionDay {
  date: string;
  contributionCount: number;
}

export interface RawContributionWeek {
  contributionDays: RawContributionDay[];
}

export interface RawContributionCollection {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalIssueContributions: number;
  totalPullRequestReviewContributions?: number;
  restrictedContributionsCount?: number;
  contributionCalendar: {
    totalContributions: number;
    weeks: RawContributionWeek[];
  };
}

export interface RawCommitHistoryNode {
  committedDate: string;
  author?: {
    user?: {
      login?: string | null;
    } | null;
  } | null;
}

export interface RawRepoNode {
  name: string;
  description: string | null;
  url: string;
  stargazerCount: number;
  forkCount: number;
  updatedAt: string;
  isFork: boolean;
  isArchived: boolean;
  primaryLanguage: {
    name: string;
    color: string | null;
  } | null;
  defaultBranchRef?: {
    target?: {
      history?: {
        nodes?: RawCommitHistoryNode[];
      };
    } | null;
  } | null;
}

export interface RawGithubGraphQLUser {
  login: string;
  name?: string | null;
  avatarUrl?: string | null;
  url: string;
  createdAt: string;
  contributionsCollection: RawContributionCollection;
  y0?: RawContributionCollection | null;
  y1?: RawContributionCollection | null;
  y2?: RawContributionCollection | null;
  repositories: {
    totalCount: number;
    nodes: RawRepoNode[];
  };
}

const DEFAULT_LANG_COLOR = "#8C867E";
const ISSUES_REVIEWS_CATEGORY = {
  name: "Issues & reviews",
  subtitle: "Pull requests, issues & reviews",
  color: "#FF6A13",
} as const;
const TOP_REPOS_LIMIT = 6;
const TOP_LANGUAGES_LIMIT = 5;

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

function formatMonthYear(isoDateOrTimestamp: string): string {
  const datePart = isoDateOrTimestamp.slice(0, 10);
  const [y, m] = datePart.split("-");
  const monthIdx = Number(m) - 1;
  if (!y || !Number.isFinite(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return "";
  }
  return `${MONTH_SHORT[monthIdx]} ${y}`;
}

function toMonToSunIndex(isoDate: string): number {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 0;
  return (parsed.getUTCDay() + 6) % 7;
}

export function computeStreaks(days: readonly GithubDay[]): {
  longestStreak: number;
  currentStreak: number;
} {
  if (days.length === 0) {
    return { longestStreak: 0, currentStreak: 0 };
  }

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
  if (days[cursor].count === 0 && cursor > 0) {
    cursor -= 1;
  }
  let currentStreak = 0;
  while (cursor >= 0 && days[cursor].count > 0) {
    currentStreak += 1;
    cursor -= 1;
  }

  return { longestStreak, currentStreak };
}

function formatCategorySubtitle(
  repos: readonly RawRepoNode[],
  repoCount: number,
  fallbackNames: readonly string[] = [],
): string {
  const sortedNames = [...repos]
    .sort(
      (a, b) =>
        (b.stargazerCount ?? 0) - (a.stargazerCount ?? 0) ||
        b.updatedAt.localeCompare(a.updatedAt),
    )
    .map((repo) => repo.name.trim())
    .filter(Boolean);

  const names =
    sortedNames.length > 0
      ? sortedNames
      : fallbackNames.map((name) => name.trim()).filter(Boolean);

  if (names.length > 0) {
    return names.slice(0, 3).join(", ");
  }

  return `${repoCount} repositories`;
}

function collectCalendarDays(
  collections: ReadonlyArray<RawContributionCollection | null | undefined>,
): Map<string, number> {
  const dayMap = new Map<string, number>();

  for (const col of collections) {
    const weeks = col?.contributionCalendar?.weeks ?? [];
    for (const week of weeks) {
      for (const day of week.contributionDays ?? []) {
        if (day?.date && Number.isFinite(day.contributionCount)) {
          const prev = dayMap.get(day.date) ?? 0;
          const next = Math.max(0, day.contributionCount);
          dayMap.set(day.date, Math.max(prev, next));
        }
      }
    }
  }

  return dayMap;
}

export function deriveGithubData(
  user: RawGithubGraphQLUser,
  config: GithubConfig,
  fetchedAt: string = new Date().toISOString(),
  isSnapshot = false,
): GithubData {
  const multiYearCollections = [
    user.y0,
    user.y1,
    user.y2,
    user.contributionsCollection,
  ];
  const dayMap = collectCalendarDays(multiYearCollections);

  const days: GithubDay[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const trailingYearDays = Array.from(
    collectCalendarDays([user.contributionsCollection]).entries(),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  let activeDays = 0;

  for (const day of days) {
    if (day.count > 0) {
      activeDays += 1;
    }
    weekdayTotals[toMonToSunIndex(day.date)] += day.count;
  }

  const activeMonthsSet = new Set<string>();
  const trailingSource = trailingYearDays.length > 0 ? trailingYearDays : days.slice(-366);
  for (const day of trailingSource) {
    if (day.count > 0) {
      activeMonthsSet.add(day.date.slice(0, 7));
    }
  }
  const monthsActive = `${Math.min(12, activeMonthsSet.size)} of 12`;

  const { longestStreak, currentStreak } = computeStreaks(days);

  const rawRepos = (user.repositories?.nodes ?? []).filter(
    (repo) => Boolean(repo?.name) && !repo.isFork && !repo.isArchived,
  );

  let totalStars = 0;
  const languageCounts = new Map<string, { color: string; count: number }>();

  for (const repo of rawRepos) {
    totalStars += Math.max(0, repo.stargazerCount ?? 0);
    const langName = repo.primaryLanguage?.name?.trim();
    if (langName) {
      const prev = languageCounts.get(langName);
      languageCounts.set(langName, {
        color: repo.primaryLanguage?.color || prev?.color || DEFAULT_LANG_COLOR,
        count: (prev?.count ?? 0) + 1,
      });
    }
  }

  const totalLangRepos = Array.from(languageCounts.values()).reduce(
    (acc, item) => acc + item.count,
    0,
  );

  const languages: GithubLanguage[] =
    totalLangRepos > 0
      ? Array.from(languageCounts.entries())
          .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
          .slice(0, TOP_LANGUAGES_LIMIT)
          .map(([name, info]) => ({
            name,
            color: info.color,
            share: Number((info.count / totalLangRepos).toFixed(4)),
          }))
      : [];

  // Build valid configured categories (ignoring "TODO"); fallback to top languages if empty
  const validConfigCategories = (config.categories ?? []).filter(
    (cat) =>
      cat.name &&
      !isTodo(cat.name) &&
      cat.color &&
      !isTodo(cat.color),
  );

  const categoryMeta = new Map<
    string,
    { name: string; subtitle: string; color: string }
  >();
  const repoToCategoryName = new Map<string, string>();

  if (validConfigCategories.length > 0) {
    const rawRepoByLower = new Map<string, RawRepoNode>();
    for (const repo of rawRepos) {
      rawRepoByLower.set(repo.name.toLowerCase(), repo);
    }

    for (const cat of validConfigCategories) {
      const cleanSub = cat.subtitle && !isTodo(cat.subtitle) ? cat.subtitle : "";
      const cleanRepoNames: string[] = [];
      const matchedRepos: RawRepoNode[] = [];
      const seenRepoNames = new Set<string>();

      for (const repoName of cat.repos ?? []) {
        if (repoName && !isTodo(repoName)) {
          const lower = repoName.toLowerCase();
          repoToCategoryName.set(lower, cat.name);
          if (!seenRepoNames.has(lower)) {
            seenRepoNames.add(lower);
            cleanRepoNames.push(repoName);
            const matched = rawRepoByLower.get(lower);
            if (matched) {
              matchedRepos.push(matched);
            }
          }
        }
      }

      const repoCount =
        matchedRepos.length > 0 ? matchedRepos.length : cleanRepoNames.length;
      const subtitle =
        cleanSub ||
        formatCategorySubtitle(matchedRepos, repoCount, cleanRepoNames);

      categoryMeta.set(cat.name, {
        name: cat.name,
        subtitle,
        color: cat.color,
      });
    }
  } else {
    const reposByLanguage = new Map<string, RawRepoNode[]>();
    for (const repo of rawRepos) {
      const langName = repo.primaryLanguage?.name?.trim();
      if (!langName) continue;
      const list = reposByLanguage.get(langName);
      if (list) {
        list.push(repo);
      } else {
        reposByLanguage.set(langName, [repo]);
      }
    }

    for (const lang of languages) {
      const langRepos = reposByLanguage.get(lang.name) ?? [];
      categoryMeta.set(lang.name, {
        name: lang.name,
        subtitle: formatCategorySubtitle(langRepos, langRepos.length),
        color: lang.color,
      });
    }
    for (const repo of rawRepos) {
      const langName = repo.primaryLanguage?.name?.trim();
      if (langName && categoryMeta.has(langName)) {
        repoToCategoryName.set(repo.name.toLowerCase(), langName);
      }
    }
  }

  // Count per-day commits grouped by category from top 30 repos
  const usernameLower = (user.login || config.username).toLowerCase();
  const commitsByDateCategory = new Map<string, Map<string, number>>();

  for (const repo of rawRepos) {
    const mappedCategory = repoToCategoryName.get(repo.name.toLowerCase());
    if (!mappedCategory) continue;

    const historyNodes = repo.defaultBranchRef?.target?.history?.nodes ?? [];
    for (const node of historyNodes) {
      if (!node?.committedDate) continue;
      const commitAuthorLogin = node.author?.user?.login?.toLowerCase();
      if (commitAuthorLogin && commitAuthorLogin !== usernameLower) {
        continue;
      }

      const dayKey = node.committedDate.slice(0, 10);
      let catCounts = commitsByDateCategory.get(dayKey);
      if (!catCounts) {
        catCounts = new Map<string, number>();
        commitsByDateCategory.set(dayKey, catCounts);
      }
      catCounts.set(mappedCategory, (catCounts.get(mappedCategory) ?? 0) + 1);
    }
  }

  const categoryTotalsMap = new Map<string, GithubCategoryTotal>();
  for (const meta of categoryMeta.values()) {
    categoryTotalsMap.set(meta.name, {
      name: meta.name,
      subtitle: meta.subtitle,
      color: meta.color,
      count: 0,
    });
  }

  const dayCategories: GithubDayCategory[] = [];
  for (const day of days) {
    if (day.count <= 0) {
      continue;
    }

    const catCounts = commitsByDateCategory.get(day.date);
    let chosenName: string = ISSUES_REVIEWS_CATEGORY.name;
    let chosenColor: string = ISSUES_REVIEWS_CATEGORY.color;
    let chosenSubtitle: string = ISSUES_REVIEWS_CATEGORY.subtitle;

    if (catCounts && catCounts.size > 0) {
      let bestCount = -1;
      for (const [catName, count] of catCounts.entries()) {
        if (count > bestCount) {
          bestCount = count;
          const meta = categoryMeta.get(catName);
          if (meta) {
            chosenName = meta.name;
            chosenColor = meta.color;
            chosenSubtitle = meta.subtitle;
          }
        }
      }
    }

    dayCategories.push({
      date: day.date,
      count: day.count,
      category: chosenName,
      color: chosenColor,
    });

    const existing = categoryTotalsMap.get(chosenName);
    if (existing) {
      existing.count += day.count;
    } else {
      categoryTotalsMap.set(chosenName, {
        name: chosenName,
        subtitle: chosenSubtitle,
        color: chosenColor,
        count: day.count,
      });
    }
  }

  const categoryTotals = Array.from(categoryTotalsMap.values())
    .filter((item) => item.count > 0 || categoryMeta.has(item.name))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // Build repos list (still populated cleanly in data contract)
  const pinnedOrder = new Map<string, number>();
  config.pinnedRepos.forEach((name, idx) => {
    pinnedOrder.set(name.toLowerCase(), idx);
  });

  const sortedRepos = [...rawRepos].sort((a, b) => {
    const aPin = pinnedOrder.get(a.name.toLowerCase());
    const bPin = pinnedOrder.get(b.name.toLowerCase());
    if (aPin !== undefined && bPin !== undefined) return aPin - bPin;
    if (aPin !== undefined) return -1;
    if (bPin !== undefined) return 1;
    if (b.stargazerCount !== a.stargazerCount) {
      return b.stargazerCount - a.stargazerCount;
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const repos: GithubRepo[] = sortedRepos.slice(0, TOP_REPOS_LIMIT).map((repo) => ({
    name: repo.name,
    description: repo.description?.trim() ?? "",
    url: repo.url,
    language: repo.primaryLanguage?.name?.trim() ?? "",
    languageColor: repo.primaryLanguage?.color || DEFAULT_LANG_COLOR,
    stars: Math.max(0, repo.stargazerCount ?? 0),
    forks: Math.max(0, repo.forkCount ?? 0),
    updatedAt: repo.updatedAt,
    ...(repoToCategoryName.get(repo.name.toLowerCase())
      ? { category: repoToCategoryName.get(repo.name.toLowerCase()) }
      : {}),
  }));

  // Sum multi-year totals across unique yearly buckets when present, otherwise fallback to single collection
  const yearlyCols = [user.y0, user.y1, user.y2].filter(
    (c): c is RawContributionCollection => Boolean(c),
  );
  const statCols =
    yearlyCols.length > 0 ? yearlyCols : [user.contributionsCollection];

  let commits = 0;
  let pullRequests = 0;
  let issues = 0;
  let publicContributions = 0;
  let restrictedTotal = 0;

  for (const col of statCols) {
    const colCommits = Math.max(0, col.totalCommitContributions ?? 0);
    const colPrs = Math.max(0, col.totalPullRequestContributions ?? 0);
    const colIssues = Math.max(0, col.totalIssueContributions ?? 0);
    const colReviews = Math.max(0, col.totalPullRequestReviewContributions ?? 0);
    const colRestricted = Math.max(0, col.restrictedContributionsCount ?? 0);
    const colCalTotal = col.contributionCalendar?.totalContributions ?? 0;

    commits += colCommits;
    pullRequests += colPrs;
    issues += colIssues;
    restrictedTotal += colRestricted;
    publicContributions += Math.max(
      colCommits + colPrs + colIssues + colReviews,
      Math.max(0, colCalTotal - colRestricted),
    );
  }

  const contributions = config.INCLUDE_PRIVATE
    ? publicContributions + restrictedTotal
    : publicContributions;

  const createdDate = new Date(user.createdAt);
  const joinedYear = Number.isNaN(createdDate.getTime())
    ? 0
    : createdDate.getUTCFullYear();

  const firstActiveDay = dayCategories[0]?.date ?? days[0]?.date ?? user.createdAt;
  const lastActiveDay =
    dayCategories[dayCategories.length - 1]?.date ??
    days[days.length - 1]?.date ??
    fetchedAt;

  return {
    username: user.login || config.username,
    displayName: user.name?.trim() || user.login || config.username,
    avatarUrl: user.avatarUrl || "",
    profileUrl: user.url || `https://github.com/${config.username}`,
    joinedAt: user.createdAt || "",
    joinedYear,
    fetchedAt,
    range: {
      from: formatMonthYear(firstActiveDay),
      to: formatMonthYear(lastActiveDay),
    },
    monthsActive,
    isSnapshot,
    totals: {
      contributions,
      commits,
      pullRequests,
      issues,
      publicRepos: Math.max(rawRepos.length, user.repositories?.totalCount ?? 0),
      stars: totalStars,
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
