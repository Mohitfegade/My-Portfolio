import statsConfig, { type ActivityPanelConfig } from "@/data/stats";
import type { PanelModel } from "@/lib/activity/types";
import { buildGithubModel } from "@/lib/github/buildGithubModel";
import { getGithubData } from "@/lib/github/fetch";
import { buildLeetcodeModel } from "@/lib/leetcode/buildLeetcodeModel";
import { getLeetcodeData } from "@/lib/leetcode/fetch";
import { isDevMode, isTodo } from "@/lib/todo";
import { buildYoutubeModel } from "@/lib/youtube/buildYoutubeModel";
import { getYoutubeData } from "@/lib/youtube/fetch";
import FlipStage from "@/components/activity/FlipStage";

function isPanelIdentifierTodo(panel: ActivityPanelConfig): boolean {
  if (panel.id === "youtube") {
    const channelId = panel.channelId?.trim() ?? "";
    if (channelId && !isTodo(channelId)) {
      return false;
    }
    const handle = panel.handle?.trim() ?? "";
    return !handle || isTodo(handle);
  }

  if (panel.id === "github" || panel.id === "leetcode") {
    const username = panel.username?.trim() ?? "";
    return !username || isTodo(username);
  }

  const candidate = panel.username?.trim() || panel.handle?.trim() || "";
  return !candidate || isTodo(candidate);
}

function createEmptyPanelFallback(panel: ActivityPanelConfig): PanelModel {
  const iconKey: PanelModel["iconKey"] =
    panel.id === "leetcode" || panel.id === "youtube" ? panel.id : "github";
  const accent =
    panel.id === "leetcode"
      ? "#FFA116"
      : panel.id === "youtube"
        ? "#FF0033"
        : "#FF6A13";
  const identity =
    panel.id === "youtube"
      ? panel.handle || panel.channelId || "TODO"
      : panel.username || "TODO";

  return {
    id: panel.id,
    label: panel.label,
    accent,
    iconKey,
    status: "empty",
    header: {
      identity,
      since: `on ${panel.label}`,
      caption: "Activity pending sync",
      range: "",
      profileUrl: "#",
    },
    avatar: { src: null, alt: `${panel.label} avatar` },
    ring: {
      ticks: [],
      centerValue: 0,
      centerLabel: "no activity",
      size: 360,
    },
    rows: [],
    stats: [],
    footnote: `${panel.label} data unavailable.`,
  };
}

type PanelBuilder = (config: ActivityPanelConfig) => Promise<PanelModel | null>;

const PANEL_BUILDERS: Partial<Record<ActivityPanelConfig["id"], PanelBuilder>> =
  {
    github: async (config) => {
      if (config.id !== "github") return null;
      const data = await getGithubData();
      const model = buildGithubModel(data);
      return { ...model, id: config.id, label: config.label };
    },
    leetcode: async (config) => {
      if (config.id !== "leetcode") return null;
      const data = await getLeetcodeData(config.username);
      const model = buildLeetcodeModel(data);
      return { ...model, id: config.id, label: config.label };
    },
    youtube: async (config) => {
      if (config.id !== "youtube") return null;
      const data = await getYoutubeData(config.handle, config.channelId);
      const model = buildYoutubeModel(data);
      return { ...model, id: config.id, label: config.label };
    },
  };

export async function ActivitySection() {
  const devMode = isDevMode();

  const settled = await Promise.allSettled(
    statsConfig.panels.map(async (panel): Promise<PanelModel | null> => {
      if (isPanelIdentifierTodo(panel)) {
        return devMode ? createEmptyPanelFallback(panel) : null;
      }

      const builder = PANEL_BUILDERS[panel.id];
      if (!builder) {
        return devMode ? createEmptyPanelFallback(panel) : null;
      }

      return builder(panel);
    }),
  );

  const visiblePanels: PanelModel[] = [];

  for (let i = 0; i < settled.length; i += 1) {
    const result = settled[i];
    const panel = statsConfig.panels[i];

    if (result.status === "rejected") {
      if (devMode) {
        visiblePanels.push(createEmptyPanelFallback(panel));
      }
      continue;
    }

    const model = result.value;
    if (!model) continue;

    if (!devMode && model.status === "empty") {
      continue;
    }

    visiblePanels.push(model);
  }

  if (visiblePanels.length === 0) {
    return null;
  }

  const hasTrailingPeriod = statsConfig.title.endsWith(".");
  const titleBody = hasTrailingPeriod
    ? statsConfig.title.slice(0, -1)
    : statsConfig.title;

  return (
    <section
      id={statsConfig.sectionId}
      aria-labelledby="activity-heading"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-[48px] md:pt-[72px] pb-[48px] md:pb-[56px] text-[var(--ink)]"
    >
      <div className="mx-auto w-full max-w-[1344px] px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="activity-heading"
            className="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[0.95] tracking-tight text-[#14110F]"
          >
            {titleBody}
            {hasTrailingPeriod ? (
              <span className="text-[#FF6A13]">.</span>
            ) : null}
          </h2>

          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#14110F]/70">
            {visiblePanels.length}{" "}
            {visiblePanels.length === 1 ? "PLATFORM" : "PLATFORMS"} · HOVER THE
            RING
          </p>
        </div>

        <FlipStage
          panels={visiblePanels}
          sectionId={statsConfig.sectionId}
          showSwitcher={visiblePanels.length > 1}
        />
      </div>
    </section>
  );
}

export default ActivitySection;
