import { createElement } from "react";
import { YoutubeActions, YoutubeRow } from "@/components/youtube";
import { buildRing } from "@/lib/activity/ring";
import type { PanelModel, StatCell } from "@/lib/activity/types";
import type { YoutubeData } from "@/lib/youtube/types";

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

function formatMonthYear(iso: string): string {
  if (!iso) return "";
  const [y, m] = iso.slice(0, 10).split("-");
  const yearNum = Number(y);
  const idx = Number(m) - 1;
  if (
    !y ||
    !Number.isFinite(yearNum) ||
    yearNum <= 1970 ||
    !Number.isFinite(idx) ||
    idx < 0 ||
    idx > 11
  ) {
    return "";
  }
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
    return "";
  }
  return `${day} ${MONTH_SHORT[idx]} ${y}`;
}

function formatRelativeDate(iso: string, referenceIso?: string): string {
  if (!iso) return "";
  const pubMs = Date.parse(iso);
  if (Number.isNaN(pubMs)) return "";

  const refCandidate = referenceIso ? Date.parse(referenceIso) : NaN;
  const refMs =
    !Number.isNaN(refCandidate) && refCandidate >= pubMs
      ? refCandidate
      : Date.now();

  const diffDays = Math.max(0, Math.floor((refMs - pubMs) / 86_400_000));
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "1d ago";
  if (diffDays < 14) return `${diffDays}d ago`;
  if (diffDays < 60) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

function formatChannelAge(joinedAt: string, fetchedAt: string): string {
  if (!joinedAt) return "—";
  const start = new Date(joinedAt);
  if (Number.isNaN(start.getTime()) || start.getUTCFullYear() <= 1970) {
    return "—";
  }

  const endCandidate = fetchedAt ? new Date(fetchedAt) : new Date();
  const isEpochPlaceholder =
    Number.isNaN(endCandidate.getTime()) ||
    endCandidate.getUTCFullYear() <= 1970;
  const end = isEpochPlaceholder ? new Date() : endCandidate;
  if (end.getTime() < start.getTime()) return "—";

  const totalMonths =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - start.getUTCMonth());

  if (totalMonths <= 0) {
    const days = Math.max(
      0,
      Math.floor((end.getTime() - start.getTime()) / 86_400_000),
    );
    return days === 1 ? "1 day" : `${days} days`;
  }
  if (totalMonths < 12) {
    return totalMonths === 1 ? "1 mo" : `${totalMonths} mos`;
  }
  const years = Math.floor(totalMonths / 12);
  return years === 1 ? "1 yr" : `${years} yrs`;
}

function buildDailyViewDays(
  uploads: ReadonlyArray<{ publishedAt: string; views: number }>,
): Array<{ date: string; count: number }> {
  const byDay = new Map<string, number>();

  for (const upload of uploads) {
    const day = upload.publishedAt.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const views = Number.isFinite(upload.views) ? Math.max(0, upload.views) : 0;
    byDay.set(day, (byDay.get(day) ?? 0) + views);
  }

  return Array.from(byDay.entries())
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

function formatWindowRange(
  days: ReadonlyArray<{ date: string; count: number }>,
): string {
  if (days.length === 0) return "";
  const sortedDates = days
    .map((d) => d.date)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
  if (sortedDates.length === 0) return "";

  const from = formatMonthYear(sortedDates[0]);
  const to = formatMonthYear(sortedDates[sortedDates.length - 1]);
  if (!from || !to) return "";
  return from === to ? from : `${from} to ${to}`;
}

/**
 * Adapts fetched/snapshot YouTube channel data into the unified activity PanelModel.
 */
export function buildYoutubeModel(data: YoutubeData): PanelModel {
  const isEmpty =
    data.isSnapshot &&
    data.videos === 0 &&
    data.views === 0 &&
    data.uploads.length === 0;
  const status = isEmpty ? "empty" : data.isSnapshot ? "snapshot" : "live";

  const identity = data.title
    ? data.handle
      ? `${data.title} (${data.handle})`
      : data.title
    : data.handle;
  const joinedMonthYear = formatMonthYear(data.joinedAt);
  const since = joinedMonthYear
    ? `on YouTube since ${joinedMonthYear}`
    : "on YouTube";
  const dailyViewDays = buildDailyViewDays(data.uploads);
  const range = formatWindowRange(dailyViewDays);

  const viewsAcrossDaysTotal = dailyViewDays.reduce(
    (sum, day) => sum + Math.max(0, day.count),
    0,
  );

  const baseRing = buildRing(dailyViewDays, () => "#FF6A13", true, {
    centerValue: viewsAcrossDaysTotal,
    centerLabel: "views across days",
    unitLabel: "views",
    referenceIso: data.fetchedAt,
  });

  const ring = {
    ...baseRing,
    ticks: baseRing.ticks.map((tick) => ({
      ...tick,
      strokeWidth: 2,
    })),
  };

  const rows: PanelModel["rows"] = data.uploads.slice(0, 4).map((u) => ({
    id: u.id || u.url,
    node: createElement(YoutubeRow, {
      upload: u,
      referenceIso: data.fetchedAt,
    }),
  }));

  const lastUploadDate = data.lastUploadAt || data.uploads[0]?.publishedAt || "";
  const lastUploadLabel =
    formatRelativeDate(lastUploadDate, data.fetchedAt) || "—";
  const channelAgeLabel = formatChannelAge(data.joinedAt, data.fetchedAt);

  const stats: StatCell[] = [];
  if (data.subscribers !== null) {
    stats.push({
      id: "subscribers",
      label: "Subscribers",
      value: data.subscribers,
      text: "",
      format: "compact",
    });
  }
  stats.push(
    {
      id: "total-views",
      label: "Total views",
      value: data.views,
      text: "",
      format: "compact",
    },
    {
      id: "videos",
      label: "Videos",
      value: data.videos,
      text: "",
      format: "int",
    },
    {
      id: "avg-views",
      label: "Avg views per video",
      value: data.avgViewsPerVideo,
      text: "",
      format: "compact",
    },
    {
      id: "last-upload",
      label: "Last upload",
      value: null,
      text: lastUploadLabel,
      format: "text",
    },
    {
      id: "channel-age",
      label: "Channel age",
      value: null,
      text: channelAgeLabel,
      format: "text",
    },
  );

  const isEpochFetched =
    !data.fetchedAt || data.fetchedAt.startsWith("1970-01-01");
  const formattedDate = formatDayMonthYear(data.fetchedAt);
  const footnote =
    isEpochFetched || !formattedDate
      ? "Not synced yet."
      : `From the YouTube Data API. Subscriber counts are rounded by YouTube. ${formattedDate}.`;

  return {
    id: "youtube",
    label: "YouTube",
    accent: "#FF0000",
    iconKey: "youtube",
    status,
    header: {
      identity,
      since,
      caption: "The rhythm: views on each upload day",
      range,
      profileUrl: data.channelUrl,
    },
    avatar: {
      src: data.avatarUrl || null,
      alt: `${data.title || data.handle} YouTube avatar`,
    },
    leftExtra: createElement(YoutubeActions, {
      channelUrl: data.channelUrl,
      latestVideoUrl: data.uploads[0]?.url,
    }),
    ring,
    rightHeading: "Latest videos",
    rows,
    stats,
    footnote,
  };
}
