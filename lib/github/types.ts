export interface GithubDay {
  date: string;
  count: number;
}

export interface GithubDayCategory {
  date: string;
  count: number;
  category: string;
  color: string;
}

export interface GithubCategoryTotal {
  name: string;
  subtitle: string;
  color: string;
  count: number;
}

export interface GithubRepo {
  name: string;
  description: string;
  url: string;
  language: string;
  languageColor: string;
  stars: number;
  forks: number;
  updatedAt: string;
  category?: string;
}

export interface GithubLanguage {
  name: string;
  color: string;
  share: number;
}

export interface GithubTotals {
  contributions: number;
  commits: number;
  pullRequests: number;
  issues: number;
  publicRepos: number;
  stars: number;
}

export interface GithubData {
  username: string;
  displayName: string;
  avatarUrl: string;
  profileUrl: string;
  joinedAt: string;
  joinedYear: number;
  fetchedAt: string;
  range: {
    from: string;
    to: string;
  };
  monthsActive: string;
  isSnapshot: boolean;
  totals: GithubTotals;
  days: GithubDay[];
  dayCategories: GithubDayCategory[];
  categoryTotals: GithubCategoryTotal[];
  weekdayTotals: number[];
  activeDays: number;
  longestStreak: number;
  currentStreak: number;
  repos: GithubRepo[];
  languages: GithubLanguage[];
}
