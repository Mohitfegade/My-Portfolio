import { createElement } from "react";
import type { PanelModel, StatCell } from "@/lib/activity/types";
import { buildRing, type RingDayInput } from "@/lib/activity/ring";
import { WeekdayBars } from "@/components/WeekdayBars";
import { LeetcodeBadges, LeetcodeRow } from "@/components/leetcode";
import { YoutubeActions, YoutubeRow } from "@/components/youtube";
import type { LeetcodeBadge } from "@/lib/leetcode/types";
import type { YoutubeUpload } from "@/lib/youtube/types";

const FIXTURE_REFERENCE_ISO = "2026-12-15T12:00:00Z";
const DAY_MS = 86_400_000;

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeAvatarDataUri(monogram: string, bg: string, fg: string): string {
  return svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><rect width="128" height="128" rx="64" fill="${bg}"/><circle cx="64" cy="64" r="56" fill="none" stroke="${fg}" stroke-opacity="0.18" stroke-width="2"/><text x="64" y="68" text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-weight="800" font-size="46" fill="${fg}">${monogram}</text></svg>`,
  );
}

function makeBadgeDataUri(label: string, accent: string): string {
  return svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="28" fill="#FFFDF8" stroke="#14110F" stroke-width="3"/><polygon points="32,12 37,24 50,25 40,34 43,47 32,40 21,47 24,34 14,25 27,24" fill="${accent}" stroke="#14110F" stroke-width="2"/><text x="32" y="54" text-anchor="middle" font-family="monospace" font-weight="700" font-size="8" fill="#14110F">${label}</text></svg>`,
  );
}

function makeThumbDataUri(tag: string, bg: string, accent: string): string {
  return svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" width="160" height="90"><rect width="160" height="90" rx="8" fill="${bg}"/><rect x="10" y="10" width="140" height="70" rx="6" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.5"/><circle cx="80" cy="42" r="14" fill="${accent}"/><polygon points="76,36 88,42 76,48" fill="#FFFDF8"/><text x="80" y="72" text-anchor="middle" font-family="monospace" font-weight="700" font-size="10" fill="#FFFDF8">${tag}</text></svg>`,
  );
}

function isoDateOffset(endIso: string, daysAgo: number): string {
  const endMs = Date.parse(endIso);
  return new Date(endMs - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

function isoWeekdayMonIndex(isoDate: string): number {
  const jsDay = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return (jsDay + 6) % 7;
}

function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatStatCell(
  id: string,
  label: string,
  value: number | null,
  format: StatCell["format"],
  textOverride?: string,
): StatCell {
  if (format === "text" || value === null) {
    return { id, label, value: null, text: textOverride ?? "—", format: "text" };
  }
  if (format === "percent") {
    return {
      id,
      label,
      value,
      text: `${Number(value.toFixed(1))}%`,
      format,
    };
  }
  if (format === "compact") {
    return {
      id,
      label,
      value,
      text: Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value),
      format,
    };
  }
  return {
    id,
    label,
    value,
    text: Math.round(value).toLocaleString("en-US"),
    format,
  };
}

/* -------------------------------------------------------------------------- */
/* 1. GitHub Fixture (Multi-category ring, WeekdayBars, 6 stats, clean avatar)*/
/* -------------------------------------------------------------------------- */

const GITHUB_CATEGORIES = [
  {
    name: "TypeScript",
    subtitle: "web-kit, api-core, cli-tools",
    color: "#3178C6",
  },
  {
    name: "Python",
    subtitle: "ml-pipeline, eval-harness",
    color: "#3572A5",
  },
  {
    name: "CSS",
    subtitle: "design-tokens, motion-ui",
    color: "#663399",
  },
  {
    name: "Issues & reviews",
    subtitle: "PR reviews & triage",
    color: "#FF6A13",
  },
] as const;

const GITHUB_CATEGORY_COLORS: Record<string, string> = Object.fromEntries(
  GITHUB_CATEGORIES.map((cat) => [cat.name, cat.color]),
);

const githubDays: RingDayInput[] = [];
const githubWeekdayTotals = [0, 0, 0, 0, 0, 0, 0];
const githubCategorySums: Record<string, number> = {
  TypeScript: 0,
  Python: 0,
  CSS: 0,
  "Issues & reviews": 0,
};

for (let daysAgo = 364; daysAgo >= 0; daysAgo -= 1) {
  const date = isoDateOffset(FIXTURE_REFERENCE_ISO, daysAgo);
  const weekday = isoWeekdayMonIndex(date);
  const seed = (daysAgo * 37 + weekday * 13) % 29;
  const active =
    weekday < 5 ? seed % 4 !== 0 : seed % 7 === 0 || seed % 11 === 0;

  if (!active) {
    githubDays.push({ date, count: 0 });
    continue;
  }

  const catIndex =
    seed < 12 ? 0 : seed < 19 ? 1 : seed < 24 ? 2 : 3;
  const category = GITHUB_CATEGORIES[catIndex].name;
  const count = 1 + ((daysAgo + weekday * 3) % 8);

  githubDays.push({ date, count, category });
  githubWeekdayTotals[weekday] += count;
  githubCategorySums[category] += count;
}

const githubActiveDays = githubDays.filter((d) => d.count > 0).length;
const githubTotalContributions = githubDays.reduce((sum, d) => sum + d.count, 0);

const githubHoverCss = GITHUB_CATEGORIES.map((cat) => {
  const slug = slugifyCategory(cat.name);
  return `
    #activity-card:has([data-cat-hover="${slug}"]:hover) .ring-tick:not([data-category="${slug}"]) { opacity: 0.16 !important; }
    #activity-card:has([data-cat-hover="${slug}"]:hover) .ring-tick[data-category="${slug}"] { opacity: 1 !important; stroke-width: 3px; }
  `;
}).join("\n");

const githubPanel: PanelModel = {
  id: "github",
  label: "GitHub",
  accent: "#FF6A13",
  iconKey: "github",
  status: "snapshot",
  header: {
    identity: "@fixture-dev",
    since: "on GitHub since Mar 2022",
    caption: "The rhythm: every tick is a day of work",
    range: "Dec 2025 to Dec 2026",
    profileUrl: "https://github.com/fixture-dev",
  },
  avatar: {
    src: null,
    alt: "Fixture developer GitHub avatar",
  },
  ring: buildRing(
    githubDays,
    (day) => GITHUB_CATEGORY_COLORS[day.category ?? "TypeScript"] ?? "#FF6A13",
    true,
    {
      centerValue: githubActiveDays,
      centerLabel: "days of work",
      centerSublabel: "in 12 months",
      unitLabel: "Contributions",
      referenceIso: FIXTURE_REFERENCE_ISO,
    },
  ),
  rows: GITHUB_CATEGORIES.map((cat) => {
    const slug = slugifyCategory(cat.name);
    const total = githubCategorySums[cat.name] ?? 0;
    return {
      id: slug,
      node: createElement(
        "div",
        {
          "data-cat-hover": slug,
          className:
            "flex h-[31px] items-center justify-between gap-2.5 rounded-lg px-1.5 transition-colors hover:bg-[#14110F]/[0.04]",
        },
        createElement(
          "div",
          { className: "flex min-w-0 items-center gap-2.5" },
          createElement("span", {
            "aria-hidden": "true",
            style: { backgroundColor: cat.color },
            className:
              "h-[14px] w-[14px] shrink-0 rounded-[3px] border border-[#14110F]/15",
          }),
          createElement(
            "div",
            { className: "min-w-0" },
            createElement(
              "p",
              {
                className:
                  "truncate font-sans text-[15px] font-bold leading-[1.1] text-[#14110F]",
              },
              cat.name,
            ),
            createElement(
              "p",
              {
                className:
                  "truncate font-sans text-[12px] leading-[1.15] text-[#14110F]/60",
              },
              cat.subtitle,
            ),
          ),
        ),
        createElement(
          "span",
          {
            className:
              "shrink-0 font-mono text-[14px] font-bold tabular-nums text-[#14110F]",
          },
          total.toLocaleString("en-US"),
        ),
      ),
    };
  }),
  rightExtra: createElement(WeekdayBars, {
    weekdayTotals: githubWeekdayTotals,
  }),
  stats: [
    formatStatCell(
      "contributions",
      "contributions",
      githubTotalContributions,
      "int",
    ),
    formatStatCell(
      "commits",
      "commits",
      Math.round(githubTotalContributions * 0.78),
      "int",
    ),
    formatStatCell("prs", "pull requests", 64, "int"),
    formatStatCell("issues", "issues filed", 29, "int"),
    formatStatCell("repos", "public repos", 24, "int"),
    formatStatCell("stars", "stars on them", 148, "int"),
  ],
  footnote:
    "[DEV FIXTURE] Synthetic multi-category GitHub data for preview only — 15 Dec 2026.",
  hoverCss: githubHoverCss,
};

/* -------------------------------------------------------------------------- */
/* 2. LeetCode Fixture (Single-orange ring, 3 LeetcodeRows, WeekdayBars)      */
/* -------------------------------------------------------------------------- */

const FIXTURE_LC_BADGES: LeetcodeBadge[] = [
  {
    name: "100 Days Badge",
    iconUrl: makeBadgeDataUri("100D", "#FF6A13"),
  },
  {
    name: "50 Days Streak",
    iconUrl: makeBadgeDataUri("50D", "#FFA116"),
  },
  {
    name: "Annual Medal",
    iconUrl: makeBadgeDataUri("2026", "#2FA866"),
  },
];

const leetcodeDays: RingDayInput[] = [];
const leetcodeWeekdayTotals = [0, 0, 0, 0, 0, 0, 0];

for (let daysAgo = 364; daysAgo >= 0; daysAgo -= 1) {
  const date = isoDateOffset(FIXTURE_REFERENCE_ISO, daysAgo);
  const weekday = isoWeekdayMonIndex(date);
  const seed = (daysAgo * 23 + weekday * 19) % 31;
  const active =
    weekday === 2 || weekday === 5 ? seed % 2 === 0 : seed % 3 === 0;

  if (!active) {
    leetcodeDays.push({ date, count: 0 });
    continue;
  }

  const count = 1 + ((daysAgo + weekday) % 6);
  leetcodeDays.push({ date, count, category: "Submissions" });
  leetcodeWeekdayTotals[weekday] += count;
}

const lcActiveDays = leetcodeDays.filter((d) => d.count > 0).length;

const LEETCODE_DIFFICULTIES = [
  { key: "easy", label: "Easy", color: "#2FA866", solved: 124, total: 840 },
  { key: "medium", label: "Medium", color: "#E8A317", solved: 168, total: 1760 },
  { key: "hard", label: "Hard", color: "#D64B3C", solved: 39, total: 780 },
] as const;

const leetcodePanel: PanelModel = {
  id: "leetcode",
  label: "LeetCode",
  accent: "#FFA116",
  iconKey: "leetcode",
  status: "snapshot",
  header: {
    identity: "@fixture-lc",
    since: "42,180 global rank",
    caption: "The rhythm: every tick is a day I solved",
    range: "Dec 2025 to Dec 2026",
    profileUrl: "https://leetcode.com/u/fixture-lc/",
  },
  avatar: {
    src: makeAvatarDataUri("LC", "#14110F", "#FFA116"),
    alt: "Fixture developer LeetCode avatar",
  },
  leftExtra: createElement(LeetcodeBadges, { badges: FIXTURE_LC_BADGES }),
  ring: buildRing(leetcodeDays, () => "#FF6A13", true, {
    centerValue: lcActiveDays,
    centerLabel: "days of work",
    centerSublabel: "in 12 months",
    unitLabel: "submissions",
    referenceIso: FIXTURE_REFERENCE_ISO,
  }),
  rows: LEETCODE_DIFFICULTIES.map((diff) => ({
    id: diff.key,
    node: createElement(LeetcodeRow, {
      label: diff.label,
      color: diff.color,
      solved: diff.solved,
      total: diff.total,
    }),
  })),
  rightExtra: createElement(WeekdayBars, {
    weekdayTotals: leetcodeWeekdayTotals,
  }),
  stats: [
    formatStatCell("solved", "Problems solved", 331, "int"),
    formatStatCell("acceptance", "Acceptance rate", 67.4, "percent"),
    formatStatCell("ranking", "Global ranking", 42180, "int"),
    formatStatCell("contest", "Contest rating", 1748, "int"),
    formatStatCell("streak", "Current streak", 14, "int"),
    formatStatCell("active-days", "Active days", lcActiveDays, "int"),
  ],
  footnote:
    "[DEV FIXTURE] Synthetic LeetCode sample data for preview only — 15 Dec 2026.",
};

/* -------------------------------------------------------------------------- */
/* 3. YouTube Fixture (Upload ticks, "Latest videos" + 4 YoutubeRows, actions)*/
/* -------------------------------------------------------------------------- */

const FIXTURE_YT_UPLOADS: YoutubeUpload[] = [
  {
    id: "fx-vid-1",
    title: "Building a 60fps Radial Activity Ring in SVG & React",
    publishedAt: "2026-12-11T16:00:00Z",
    thumbUrl: makeThumbDataUri("SVG RING", "#14110F", "#FF6A13"),
    views: 14800,
    durationSec: 812,
    url: "https://www.youtube.com/watch?v=fixture0001",
  },
  {
    id: "fx-vid-2",
    title: "Next.js 16 ISR Caching Patterns for Live Portfolio Data",
    publishedAt: "2026-11-24T15:30:00Z",
    thumbUrl: makeThumbDataUri("NEXT 16", "#231E1A", "#FF0033"),
    views: 9320,
    durationSec: 645,
    url: "https://www.youtube.com/watch?v=fixture0002",
  },
  {
    id: "fx-vid-3",
    title: "Choreographing Web Animations API Flip Transitions",
    publishedAt: "2026-11-02T14:00:00Z",
    thumbUrl: makeThumbDataUri("WAAPI FLIP", "#1A2229", "#3178C6"),
    views: 6450,
    durationSec: 530,
    url: "https://www.youtube.com/watch?v=fixture0003",
  },
  {
    id: "fx-vid-4",
    title: "Zero-Dependency Particle Physics on HTML5 Canvas",
    publishedAt: "2026-10-12T17:15:00Z",
    thumbUrl: makeThumbDataUri("CANVAS 2D", "#1E261C", "#2FA866"),
    views: 11200,
    durationSec: 940,
    url: "https://www.youtube.com/watch?v=fixture0004",
  },
];

const youtubeUploadOffsets = [
  4, 21, 43, 64, 82, 103, 121, 144, 165, 189, 210, 232, 256, 279, 304, 331, 352,
];

const youtubeDays: RingDayInput[] = Array.from({ length: 365 }, (_, idx) => {
  const daysAgo = 364 - idx;
  const date = isoDateOffset(FIXTURE_REFERENCE_ISO, daysAgo);
  const uploadCount = youtubeUploadOffsets.includes(daysAgo)
    ? daysAgo % 4 === 0
      ? 2
      : 1
    : 0;
  return {
    date,
    count: uploadCount,
    category: uploadCount > 0 ? "Uploads" : undefined,
  };
});

const ytUploads12m = youtubeDays.reduce((sum, d) => sum + d.count, 0);

const youtubePanel: PanelModel = {
  id: "youtube",
  label: "YouTube",
  accent: "#FF0000",
  iconKey: "youtube",
  status: "snapshot",
  header: {
    identity: "Fixture Studio (@fixturechannel)",
    since: "on YouTube since Aug 2023",
    caption: "The rhythm: every tick is a day I published",
    range: "Dec 2025 to Dec 2026",
    profileUrl: "https://www.youtube.com/@fixturechannel",
  },
  avatar: {
    src: makeAvatarDataUri("YT", "#FF0033", "#FFFDF8"),
    alt: "Fixture Studio YouTube avatar",
  },
  leftExtra: createElement(YoutubeActions, {
    channelUrl: "https://www.youtube.com/@fixturechannel",
    latestVideoUrl: FIXTURE_YT_UPLOADS[0].url,
  }),
  ring: buildRing(youtubeDays, () => "#FF6A13", true, {
    centerValue: ytUploads12m,
    centerLabel: "uploads in 12 months",
    unitLabel: "uploads",
    referenceIso: FIXTURE_REFERENCE_ISO,
  }),
  rightHeading: "Latest videos",
  rows: FIXTURE_YT_UPLOADS.map((upload) => ({
    id: upload.id,
    node: createElement(YoutubeRow, {
      upload,
      referenceIso: FIXTURE_REFERENCE_ISO,
    }),
  })),
  stats: [
    formatStatCell("subscribers", "Subscribers", 12400, "compact"),
    formatStatCell("views", "Total views", 284500, "compact"),
    formatStatCell("videos", "Videos", 38, "int"),
    formatStatCell("avg-views", "Avg views per video", 7487, "compact"),
    formatStatCell("last-upload", "Last upload", null, "text", "4d ago"),
    formatStatCell("channel-age", "Channel age", null, "text", "3 yrs"),
  ],
  footnote:
    "[DEV FIXTURE] Synthetic YouTube sample data for preview only — 15 Dec 2026.",
};

export const FIXTURE_PANELS: PanelModel[] = [
  githubPanel,
  leetcodePanel,
  youtubePanel,
];
