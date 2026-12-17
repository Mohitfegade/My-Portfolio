import { createElement } from "react";
import BadgeRow from "@/components/BadgeRow";
import { CategoryRowContent } from "@/components/CategoryList";
import WeekdayBars from "@/components/WeekdayBars";
import githubConfig from "@/data/github";
import type { PanelModel, RingModel, StatCell } from "@/lib/activity/types";
import { buildRingGeometry, slugifyCategory } from "@/lib/github/ringGeometry";
import type { GithubCategoryTotal, GithubData } from "@/lib/github/types";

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

const MAX_CATEGORY_ROWS = 6;

function formatMonthYear(iso: string): string {
  if (!iso) return "";
  const [y, m] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  if (!y || !Number.isFinite(idx) || idx < 0 || idx > 11) return "";
  return `${MONTH_SHORT[idx]} ${y}`;
}

function formatDayMonthYear(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  const day = Number(d);
  if (
    !y ||
    !Number.isFinite(idx) ||
    idx < 0 ||
    idx > 11 ||
    !Number.isFinite(day)
  ) {
    return iso.slice(0, 10);
  }
  return `${day} ${MONTH_SHORT[idx]} ${y}`;
}

function groupGithubCategories(
  categories: readonly GithubCategoryTotal[],
): GithubCategoryTotal[] {
  if (categories.length <= MAX_CATEGORY_ROWS) {
    return [...categories];
  }

  const topFive = categories.slice(0, MAX_CATEGORY_ROWS - 1);
  const rest = categories.slice(MAX_CATEGORY_ROWS - 1);
  const otherCount = rest.reduce((sum, cat) => sum + cat.count, 0);
  const restNames = rest.map((cat) => cat.name.trim()).filter(Boolean);
  const otherSubtitle =
    restNames.length > 0 && restNames.length <= 3
      ? restNames.join(", ")
      : `${rest.length} categories`;

  return [
    ...topFive,
    {
      name: "Other",
      subtitle: otherSubtitle,
      color: "#8C867E",
      count: otherCount,
    },
  ];
}

function buildCategoryHoverCss(
  categories: readonly GithubCategoryTotal[],
): string {
  const topLimit = MAX_CATEGORY_ROWS - 1;
  const topCategories =
    categories.length > MAX_CATEGORY_ROWS
      ? categories.slice(0, topLimit)
      : categories;

  const rules = topCategories
    .map((cat) => {
      const slug = slugifyCategory(cat.name);
      if (!slug) return "";
      return `
        #activity-card:has([data-cat-hover="${slug}"]:hover) .ring-tick:not([data-category="${slug}"]) { opacity: 0.16 !important; }
        #activity-card:has([data-cat-hover="${slug}"]:hover) .ring-tick[data-category="${slug}"] { opacity: 1 !important; stroke-width: 3px; }
      `;
    })
    .filter(Boolean);

  if (categories.length > MAX_CATEGORY_ROWS) {
    const otherSlugs = Array.from(
      new Set(
        categories
          .slice(topLimit)
          .map((cat) => slugifyCategory(cat.name))
          .filter(Boolean),
      ),
    );

    if (otherSlugs.length > 0) {
      const notSelectors = otherSlugs
        .map((slug) => `:not([data-category="${slug}"])`)
        .join("");
      const matchSelectors = otherSlugs
        .map(
          (slug) =>
            `#activity-card:has([data-cat-hover="other"]:hover) .ring-tick[data-category="${slug}"]`,
        )
        .join(",\n        ");

      rules.push(`
        #activity-card:has([data-cat-hover="other"]:hover) .ring-tick${notSelectors} { opacity: 0.16 !important; }
        ${matchSelectors} { opacity: 1 !important; stroke-width: 3px; }
      `);
    }
  }

  return rules.join("\n");
}

/** Read-only adapter converting `GithubData` into the shared `PanelModel` contract. */
export function buildGithubModel(data: GithubData): PanelModel {
  const geometry = buildRingGeometry(
    data.dayCategories,
    data.fetchedAt,
    data.joinedYear,
  );

  const yearCount = geometry.years.length;
  const ring: RingModel = {
    size: geometry.viewBoxSize ?? 360,
    centerValue: data.activeDays,
    centerLabel: "days of work",
    centerSublabel: `in ${data.monthsActive} months`,
    unitLabel: "contributions",
    ariaLabel:
      yearCount > 0
        ? `Contribution rhythm across ${yearCount} ${yearCount === 1 ? "year" : "years"}, ${data.activeDays} active days in ${data.monthsActive} months`
        : `Contribution rhythm, ${data.activeDays} active days in ${data.monthsActive} months`,
    tracks: geometry.years.map((t) => ({
      key: String(t.year),
      radius: t.radius,
      bandThickness: t.bandThickness ?? geometry.bandThickness ?? 26,
      label: String(t.year),
      labelX: t.labelX,
      labelY: t.labelY,
    })),
    months: geometry.months,
    nowMarker: geometry.nowMarker,
    notch:
      geometry.notchX !== undefined &&
      geometry.notchY1 !== undefined &&
      geometry.notchY2 !== undefined
        ? { x: geometry.notchX, y1: geometry.notchY1, y2: geometry.notchY2 }
        : null,
    monthlyTotals: geometry.monthlyTotals,
    ticks: geometry.ticks.map((tick) => ({
      x1: tick.x1,
      y1: tick.y1,
      x2: tick.x2,
      y2: tick.y2,
      color: tick.color,
      opacity: 1,
      date: tick.date,
      formattedDate: tick.formattedDate,
      count: tick.count,
      category: tick.category,
      categorySlug: tick.categorySlug,
      delayMs: tick.delayMs,
      strokeWidth: tick.count >= 5 ? 2.5 : 2,
    })),
  };

  const totalsAllZero =
    data.totals.contributions === 0 &&
    data.totals.commits === 0 &&
    data.totals.pullRequests === 0 &&
    data.totals.issues === 0 &&
    data.totals.publicRepos === 0 &&
    data.totals.stars === 0 &&
    data.dayCategories.length === 0;

  const status: PanelModel["status"] =
    data.isSnapshot && totalsAllZero
      ? "empty"
      : data.isSnapshot
        ? "snapshot"
        : "live";

  const joinedMonthYear = formatMonthYear(data.joinedAt);
  const fetchedDateLabel = formatDayMonthYear(data.fetchedAt);
  const hasRange = Boolean(data.range.from && data.range.to);

  const groupedCategories = groupGithubCategories(data.categoryTotals);
  const rows = groupedCategories.map((cat, idx) => {
    const slug = slugifyCategory(cat.name);
    return {
      id: `github-cat-${slug || idx}`,
      node: createElement(
        "div",
        {
          "data-cat-hover": slug,
          className:
            "flex h-[31px] items-center justify-between gap-2.5 rounded-lg px-1.5 transition-colors hover:bg-[#14110F]/[0.04]",
        },
        createElement(CategoryRowContent, { category: cat }),
      ),
    };
  });

  const stats: StatCell[] = [
    {
      id: "contributions",
      label: "contributions",
      value: data.totals.contributions,
      text: data.totals.contributions.toLocaleString("en-US"),
      format: "int",
    },
    {
      id: "commits",
      label: "commits",
      value: data.totals.commits,
      text: data.totals.commits.toLocaleString("en-US"),
      format: "int",
    },
    {
      id: "prs",
      label: "pull requests",
      value: data.totals.pullRequests,
      text: data.totals.pullRequests.toLocaleString("en-US"),
      format: "int",
    },
    {
      id: "issues",
      label: "issues filed",
      value: data.totals.issues,
      text: data.totals.issues.toLocaleString("en-US"),
      format: "int",
    },
    {
      id: "repos",
      label: "public repos",
      value: data.totals.publicRepos,
      text: data.totals.publicRepos.toLocaleString("en-US"),
      format: "int",
    },
    {
      id: "stars",
      label: "stars on them",
      value: data.totals.stars,
      text: data.totals.stars.toLocaleString("en-US"),
      format: "int",
    },
  ];

  const footnote = `Everything since ${joinedMonthYear || "joining"}, when I joined GitHub. Every tick is a day I contributed. From GitHub, ${fetchedDateLabel}.${!githubConfig.INCLUDE_PRIVATE ? " Public activity only." : ""}`;

  return {
    id: "github",
    label: "GitHub",
    accent: "#FF6A13",
    iconKey: "github",
    status,
    header: {
      identity: `@${data.username}`,
      since: joinedMonthYear ? `on GitHub since ${joinedMonthYear}` : "on GitHub",
      caption: "The rhythm: every tick is a day of work",
      range: hasRange ? `${data.range.from} to ${data.range.to}` : "",
      profileUrl: data.profileUrl,
    },
    avatar: {
      src: data.avatarUrl || null,
      alt: `${data.username}'s GitHub avatar`,
    },
    leftExtra:
      githubConfig.badges.length > 0
        ? createElement(BadgeRow, { badges: githubConfig.badges })
        : undefined,
    ring,
    rows,
    rightExtra: createElement(WeekdayBars, { weekdayTotals: data.weekdayTotals }),
    stats,
    footnote,
    hoverCss: buildCategoryHoverCss(data.categoryTotals),
  };
}

export default buildGithubModel;
