export interface LeetcodeDay {
  date: string;
  count: number;
}

export interface LeetcodeBadge {
  name: string;
  iconUrl: string;
}

export interface LeetcodeContest {
  rating: number;
  globalRanking: number;
  attendedContestsCount: number;
  topPercentage: number;
}

export interface LeetcodeDifficultyCounts {
  all: number;
  easy: number;
  medium: number;
  hard: number;
}

export interface LeetcodeData {
  username: string;
  profileUrl: string;
  avatarUrl: string;
  ranking: number;
  solved: LeetcodeDifficultyCounts;
  totals: LeetcodeDifficultyCounts;
  acceptanceRate: number;
  totalSubmissions: number;
  days: LeetcodeDay[]; // last 12 months
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  weekdayTotals: number[]; // length 7, Mon..Sun
  badges: LeetcodeBadge[];
  contest?: LeetcodeContest;
  fetchedAt: string;
  isSnapshot: boolean;
}
