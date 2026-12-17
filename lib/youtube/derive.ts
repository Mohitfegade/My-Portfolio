import { isTodo } from "@/lib/todo";
import type { YoutubeData, YoutubeDay, YoutubeUpload } from "./types";

export interface RawYoutubeThumbnail {
  url?: string;
  width?: number;
  height?: number;
}

export interface RawYoutubeThumbnails {
  default?: RawYoutubeThumbnail;
  medium?: RawYoutubeThumbnail;
  high?: RawYoutubeThumbnail;
  standard?: RawYoutubeThumbnail;
  maxres?: RawYoutubeThumbnail;
}

export interface RawYoutubeChannelItem {
  id?: string;
  snippet?: {
    title?: string;
    customUrl?: string;
    publishedAt?: string;
    thumbnails?: RawYoutubeThumbnails;
  };
  statistics?: {
    viewCount?: string;
    subscriberCount?: string;
    hiddenSubscriberCount?: boolean;
    videoCount?: string;
  };
  contentDetails?: {
    relatedPlaylists?: {
      uploads?: string;
    };
  };
}

export interface RawYoutubePlaylistItem {
  snippet?: {
    publishedAt?: string;
    title?: string;
    thumbnails?: RawYoutubeThumbnails;
    resourceId?: {
      videoId?: string;
    };
  };
  contentDetails?: {
    videoId?: string;
    videoPublishedAt?: string;
  };
}

export interface RawYoutubeVideoItem {
  id?: string;
  snippet?: {
    publishedAt?: string;
    title?: string;
    thumbnails?: RawYoutubeThumbnails;
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
  };
}

export interface DeriveYoutubeParams {
  channel: RawYoutubeChannelItem;
  playlistItems: readonly RawYoutubePlaylistItem[];
  videoItems: readonly RawYoutubeVideoItem[];
  handle: string;
  channelId?: string;
  fetchedAt: string;
  isSnapshot?: boolean;
}

/** Parses an ISO 8601 duration string (e.g. `PT1H2M3S`) into total seconds. */
export function parseIsoDurationSeconds(iso: string): number {
  if (!iso || typeof iso !== "string") return 0;
  const trimmed = iso.trim();
  if (!trimmed) return 0;

  const match =
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(
      trimmed
    );
  if (!match) return 0;

  const [, daysStr, hoursStr, minutesStr, secondsStr] = match;
  if (!daysStr && !hoursStr && !minutesStr && !secondsStr) {
    return 0;
  }

  const days = Number(daysStr ?? 0);
  const hours = Number(hoursStr ?? 0);
  const minutes = Number(minutesStr ?? 0);
  const seconds = Number(secondsStr ?? 0);

  const total = days * 86400 + hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) && total >= 0 ? Math.round(total) : 0;
}

/** Returns the UTC cutoff Date exactly 12 months before `now`. */
export function getTwelveMonthsAgo(now: Date): Date {
  const cutoff = new Date(now.getTime());
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  return cutoff;
}

function parseStatCount(value: string | number | undefined): number {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n);
}

function pickThumbnailUrl(thumbnails?: RawYoutubeThumbnails): string {
  return (
    thumbnails?.medium?.url ??
    thumbnails?.high?.url ??
    thumbnails?.standard?.url ??
    thumbnails?.maxres?.url ??
    thumbnails?.default?.url ??
    ""
  );
}

function normalizeHandle(handle: string): string {
  const trimmed = handle.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

function buildUploads(
  playlistItems: readonly RawYoutubePlaylistItem[],
  videoItems: readonly RawYoutubeVideoItem[]
): YoutubeUpload[] {
  const videoById = new Map<string, RawYoutubeVideoItem>();
  for (const video of videoItems) {
    const id = video.id?.trim();
    if (id) {
      videoById.set(id, video);
    }
  }

  const seenIds = new Set<string>();
  const uploads: YoutubeUpload[] = [];

  for (const item of playlistItems) {
    const id = (
      item.contentDetails?.videoId ||
      item.snippet?.resourceId?.videoId ||
      ""
    ).trim();
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const video = videoById.get(id);
    const publishedAt =
      video?.snippet?.publishedAt ||
      item.contentDetails?.videoPublishedAt ||
      item.snippet?.publishedAt ||
      "";
    const title = video?.snippet?.title || item.snippet?.title || "";
    const thumbUrl = pickThumbnailUrl(
      video?.snippet?.thumbnails ?? item.snippet?.thumbnails
    );
    const views = parseStatCount(video?.statistics?.viewCount);
    const durationSec = parseIsoDurationSeconds(
      video?.contentDetails?.duration ?? ""
    );

    uploads.push({
      id,
      title,
      publishedAt,
      thumbUrl,
      views,
      durationSec,
      url: `https://www.youtube.com/watch?v=${id}`,
    });
  }

  uploads.sort((a, b) => {
    const aMs = Date.parse(a.publishedAt);
    const bMs = Date.parse(b.publishedAt);
    const safeA = Number.isFinite(aMs) ? aMs : 0;
    const safeB = Number.isFinite(bMs) ? bMs : 0;
    return safeB - safeA;
  });

  return uploads;
}

function buildUploadDays(
  uploads: readonly YoutubeUpload[],
  now: Date
): YoutubeDay[] {
  const cutoffMs = getTwelveMonthsAgo(now).getTime();
  const countsByDate = new Map<string, number>();

  for (const upload of uploads) {
    const publishedMs = Date.parse(upload.publishedAt);
    if (!Number.isFinite(publishedMs) || publishedMs < cutoffMs) {
      continue;
    }
    const dateKey = new Date(publishedMs).toISOString().slice(0, 10);
    countsByDate.set(dateKey, (countsByDate.get(dateKey) ?? 0) + 1);
  }

  return Array.from(countsByDate.entries())
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, count]) => ({ date, count }));
}

/** Derives normalized `YoutubeData` from YouTube Data API v3 payloads. */
export function deriveYoutubeData({
  channel,
  playlistItems,
  videoItems,
  handle,
  channelId,
  fetchedAt,
  isSnapshot = false,
}: DeriveYoutubeParams): YoutubeData {
  const rawHandle = !isTodo(handle) && handle.trim()
    ? handle.trim()
    : (channel.snippet?.customUrl?.trim() ?? "");
  const normalizedHandle = normalizeHandle(rawHandle);
  const resolvedChannelId =
    channel.id?.trim() ||
    (!isTodo(channelId) && channelId?.trim() ? channelId.trim() : "");

  let channelUrl = "";
  if (normalizedHandle) {
    channelUrl = `https://www.youtube.com/${
      normalizedHandle.startsWith("@")
        ? normalizedHandle
        : `@${normalizedHandle}`
    }`;
  } else if (resolvedChannelId) {
    channelUrl = `https://www.youtube.com/channel/${resolvedChannelId}`;
  }

  const statistics = channel.statistics;
  const subscribers = statistics?.hiddenSubscriberCount
    ? null
    : parseStatCount(statistics?.subscriberCount);
  const views = parseStatCount(statistics?.viewCount);
  const videos = parseStatCount(statistics?.videoCount);
  const avgViewsPerVideo = videos > 0 ? Math.round(views / videos) : 0;

  const uploads = buildUploads(playlistItems, videoItems);
  const parsedNow = new Date(fetchedAt);
  const referenceNow = Number.isNaN(parsedNow.getTime())
    ? new Date()
    : parsedNow;
  const uploadDays = buildUploadDays(uploads, referenceNow);

  return {
    handle: normalizedHandle,
    channelId: resolvedChannelId,
    channelUrl,
    title: channel.snippet?.title?.trim() ?? "",
    avatarUrl: pickThumbnailUrl(channel.snippet?.thumbnails),
    joinedAt: channel.snippet?.publishedAt ?? "",
    subscribers,
    views,
    videos,
    avgViewsPerVideo,
    lastUploadAt: uploads[0]?.publishedAt ?? "",
    uploads,
    uploadDays,
    fetchedAt,
    isSnapshot,
  };
}
