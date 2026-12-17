export type ActivityPanelConfig =
  | { id: "github"; label: string; username: string }
  | { id: "leetcode"; label: string; username: string }
  | { id: "youtube"; label: string; handle: string; channelId?: string }
  | {
      id: "linkedin" | "instagram";
      label: string;
      username?: string;
      handle?: string;
    };

export const statsConfig = {
  sectionId: "activity",
  title: "Built in the open.",
  panels: [
    { id: "github", label: "GitHub", username: "Mohitfegade" },
    { id: "leetcode", label: "LeetCode", username: "Mohit_fegade" },
    {
      id: "youtube",
      label: "YouTube",
      handle: "@mohitfegadeofficial",
      channelId: "UCJfwbdCkuQmvSDckCjIq-gw",
    },
  ] as readonly ActivityPanelConfig[],
};

export default statsConfig;
