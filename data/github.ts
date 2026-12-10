export interface GithubCategoryConfig {
  name: string;
  subtitle: string;
  color: string;
  repos: readonly string[];
}

export interface GithubBadgeConfig {
  image: string;
  title: string;
  description: string;
  count?: number;
}

export interface GithubConfig {
  username: string;
  INCLUDE_PRIVATE: boolean;
  pinnedRepos: readonly string[];
  categories: readonly GithubCategoryConfig[];
  badges: readonly GithubBadgeConfig[];
}

export const githubConfig: GithubConfig = {
  username: "Mohitfegade",
  INCLUDE_PRIVATE: false,
  pinnedRepos: [],
  categories: [],
  badges: [],
};

export default githubConfig;
