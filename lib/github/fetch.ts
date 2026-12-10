import githubConfig from "@/data/github";
import snapshotData from "@/data/github-snapshot.json";
import { deriveGithubData, type RawGithubGraphQLUser } from "./derive";
import type { GithubData } from "./types";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const PLACEHOLDER_TOKEN = "PASTE_YOUR_TOKEN_HERE";
const REVALIDATE_SECONDS = 21600; // 6 hours

export const GITHUB_GRAPHQL_QUERY = `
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

function getSnapshotFallback(): GithubData {
  const base = snapshotData as GithubData;
  return {
    ...base,
    username: base.username || githubConfig.username,
    displayName: base.displayName || base.username || githubConfig.username,
    profileUrl:
      base.profileUrl || `https://github.com/${githubConfig.username}`,
    dayCategories: base.dayCategories ?? [],
    categoryTotals: base.categoryTotals ?? [],
    range: base.range ?? { from: "", to: "" },
    monthsActive: base.monthsActive ?? "0 of 12",
    isSnapshot: true,
  };
}

function resolveValidToken(): string | null {
  const raw = process.env.GITHUB_TOKEN?.trim();
  if (!raw || raw === PLACEHOLDER_TOKEN) {
    return null;
  }
  return raw;
}

function buildYearQueryVariables(login: string, now: Date) {
  const currentYear = now.getUTCFullYear();
  return {
    login,
    y0From: `${currentYear - 2}-01-01T00:00:00Z`,
    y0To: `${currentYear - 2}-12-31T23:59:59Z`,
    y1From: `${currentYear - 1}-01-01T00:00:00Z`,
    y1To: `${currentYear - 1}-12-31T23:59:59Z`,
    y2From: `${currentYear}-01-01T00:00:00Z`,
    y2To: now.toISOString(),
    historySince: `${currentYear - 2}-01-01T00:00:00Z`,
  };
}

export async function getGithubData(): Promise<GithubData> {
  const token = resolveValidToken();
  if (!token) {
    return getSnapshotFallback();
  }

  const now = new Date();

  try {
    const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "msf-portfolio",
      },
      body: JSON.stringify({
        query: GITHUB_GRAPHQL_QUERY,
        variables: buildYearQueryVariables(githubConfig.username, now),
      }),
      next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!response.ok) {
      return getSnapshotFallback();
    }

    const payload = (await response.json()) as {
      data?: { user?: RawGithubGraphQLUser | null };
      errors?: unknown[];
    };

    const user = payload?.data?.user;
    if (!user || !user.contributionsCollection?.contributionCalendar) {
      return getSnapshotFallback();
    }

    return deriveGithubData(user, githubConfig, now.toISOString(), false);
  } catch {
    return getSnapshotFallback();
  }
}

export default getGithubData;
