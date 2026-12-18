import type { UploadDayPoint } from "@/components/book/art/SideCard";
import { storyData } from "@/data/story";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const PLACEHOLDER_API_KEY = "PASTE_YOUR_KEY_HERE";
const REVALIDATE_SECONDS = 21600; // 6 hours
const MAX_FEED_ITEMS = 6;
const MAX_CALENDAR_PLAYLIST_ITEMS = 50;

interface RawThumbnail {
  url?: string;
}

interface RawThumbnails {
  default?: RawThumbnail;
  medium?: RawThumbnail;
  high?: RawThumbnail;
  standard?: RawThumbnail;
  maxres?: RawThumbnail;
}

interface RawChannelItem {
  id?: string;
  snippet?: {
    title?: string;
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

interface RawPlaylistItem {
  snippet?: {
    title?: string;
    publishedAt?: string;
    thumbnails?: RawThumbnails;
    resourceId?: {
      videoId?: string;
    };
  };
  contentDetails?: {
    videoId?: string;
    videoPublishedAt?: string;
  };
}

interface RawVideoItem {
  id?: string;
  snippet?: {
    title?: string;
    publishedAt?: string;
    thumbnails?: RawThumbnails;
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
  };
}

function resolveApiKey(): string | null {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key || key === PLACEHOLDER_API_KEY) {
    return null;
  }
  return key;
}

async function fetchYoutubeJson<T>(
  endpoint: string,
  params: URLSearchParams,
): Promise<T | null> {
  const response = await fetch(
    `${YOUTUBE_API_BASE}/${endpoint}?${params.toString()}`,
    { next: { revalidate: REVALIDATE_SECONDS } },
  );
  if (!response.ok) {
    return null;
  }
  return (await response.json()) as T;
}

function pickThumbnailUrl(
  thumbnails: RawThumbnails | undefined,
  videoId: string,
): string {
  return (
    thumbnails?.high?.url ??
    thumbnails?.medium?.url ??
    thumbnails?.maxres?.url ??
    thumbnails?.standard?.url ??
    thumbnails?.default?.url ??
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  );
}

function formatDurationLabel(iso?: string): string | undefined {
  if (!iso || typeof iso !== "string") return undefined;
  const match =
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(
      iso.trim(),
    );
  if (!match) return undefined;

  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0) + days * 24;
  const minutes = Number(match[3] ?? 0);
  const seconds = Math.round(Number(match[4] ?? 0));
  const totalSec = hours * 3600 + minutes * 60 + seconds;

  if (!Number.isFinite(totalSec) || totalSec <= 0) return undefined;

  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

function parseViewCount(raw?: string): number | undefined {
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.round(parsed);
}

function mapVideoToStoryItem(
  video: RawVideoItem,
  pinned: boolean,
  playlistFallback?: RawPlaylistItem,
): StoryItem | null {
  const id = video.id?.trim();
  if (!id) return null;

  const title =
    video.snippet?.title?.trim() ||
    playlistFallback?.snippet?.title?.trim() ||
    "Untitled video";

  const dateISO =
    video.snippet?.publishedAt?.trim() ||
    playlistFallback?.contentDetails?.videoPublishedAt?.trim() ||
    playlistFallback?.snippet?.publishedAt?.trim() ||
    undefined;

  const coverSrc = pickThumbnailUrl(
    video.snippet?.thumbnails ?? playlistFallback?.snippet?.thumbnails,
    id,
  );
  const durationLabel = formatDurationLabel(video.contentDetails?.duration);
  const views = parseViewCount(video.statistics?.viewCount);

  return {
    id: `yt-${id}`,
    platform: "youtube",
    kind: "video",
    title,
    coverSrc,
    videoId: id,
    url: `https://www.youtube.com/watch?v=${id}`,
    ...(dateISO ? { dateISO } : {}),
    ...(durationLabel ? { durationLabel } : {}),
    ...(views !== undefined ? { views } : {}),
    pinned,
  };
}

function summarizeUploadDays(dates: readonly (string | undefined)[]): UploadDayPoint[] {
  const counts = new Map<string, number>();
  for (const raw of dates) {
    if (!raw || typeof raw !== "string") continue;
    const day = raw.trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));
}

export interface StoryYoutubeChannelStats {
  title: string | null;
  subscribers: number | null;
  views: number | null;
  videos: number | null;
  uploadsIn12Months: number;
}

export interface StoryYoutubeData {
  items: StoryItem[];
  uploadDays: UploadDayPoint[];
  channel: StoryYoutubeChannelStats;
}

/**
 * Fetches pinned + latest YouTube uploads plus real upload day counts and channel metrics
 * for the Passport Book YouTube spread and heat-strip side card.
 * Never invents counts and falls back cleanly on error or missing key.
 */
export async function getStoryYoutubeData(
  channelId: string = storyData.youtube.channelId,
  pinnedVideoIds: readonly string[] = storyData.youtube.pinnedVideoIds,
  manualItems: readonly StoryItem[] = storyData.youtube.manualItems,
): Promise<StoryYoutubeData> {
  const fallbackItems = [...manualItems];
  const fallbackDays = summarizeUploadDays(fallbackItems.map((i) => i.dateISO));
  const fallbackChannel: StoryYoutubeChannelStats = {
    title: null,
    subscribers: null,
    views: null,
    videos: fallbackItems.length > 0 ? fallbackItems.length : null,
    uploadsIn12Months: fallbackDays.reduce((sum, d) => sum + d.count, 0),
  };

  const apiKey = resolveApiKey();
  const trimmedChannelId = typeof channelId === "string" ? channelId.trim() : "";

  if (!apiKey || !trimmedChannelId || isTodo(trimmedChannelId)) {
    return {
      items: fallbackItems,
      uploadDays: fallbackDays,
      channel: fallbackChannel,
    };
  }

  const normalizedPinned = Array.from(
    new Set(
      pinnedVideoIds
        .map((id) => (typeof id === "string" ? id.trim() : ""))
        .filter((id) => Boolean(id) && !isTodo(id)),
    ),
  );
  const pinnedSet = new Set(normalizedPinned);

  try {
    const channelParams = new URLSearchParams({
      part: "snippet,statistics,contentDetails",
      id: trimmedChannelId,
      key: apiKey,
    });
    const channelPayload = await fetchYoutubeJson<{ items?: RawChannelItem[] }>(
      "channels",
      channelParams,
    );
    const channelItem = channelPayload?.items?.[0];
    const uploadsPlaylistId =
      channelItem?.contentDetails?.relatedPlaylists?.uploads?.trim();

    const channelStatsBase: StoryYoutubeChannelStats = {
      title: channelItem?.snippet?.title?.trim() || null,
      subscribers: channelItem?.statistics?.hiddenSubscriberCount
        ? null
        : (parseViewCount(channelItem?.statistics?.subscriberCount) ?? null),
      views: parseViewCount(channelItem?.statistics?.viewCount) ?? null,
      videos:
        parseViewCount(channelItem?.statistics?.videoCount) ??
        fallbackChannel.videos,
      uploadsIn12Months: fallbackChannel.uploadsIn12Months,
    };

    if (!uploadsPlaylistId) {
      return {
        items: fallbackItems,
        uploadDays: fallbackDays,
        channel: channelStatsBase,
      };
    }

    const playlistParams = new URLSearchParams({
      part: "snippet,contentDetails",
      playlistId: uploadsPlaylistId,
      maxResults: String(MAX_CALENDAR_PLAYLIST_ITEMS),
      key: apiKey,
    });
    const playlistPayload = await fetchYoutubeJson<{
      items?: RawPlaylistItem[];
    }>("playlistItems", playlistParams);

    if (!playlistPayload || !Array.isArray(playlistPayload.items)) {
      return {
        items: fallbackItems,
        uploadDays: fallbackDays,
        channel: channelStatsBase,
      };
    }

    const allUploadDates: Array<string | undefined> = [];
    const playlistById = new Map<string, RawPlaylistItem>();
    const uploadIds: string[] = [];
    const yearAgoMs = Date.now() - 365 * 86_400_000;
    let uploads12m = 0;

    for (const item of playlistPayload.items) {
      const published =
        item.contentDetails?.videoPublishedAt ?? item.snippet?.publishedAt;
      if (published) {
        allUploadDates.push(published);
        const pubMs = Date.parse(published);
        if (Number.isFinite(pubMs) && pubMs >= yearAgoMs) {
          uploads12m += 1;
        }
      }

      const videoId = (
        item.contentDetails?.videoId ||
        item.snippet?.resourceId?.videoId ||
        ""
      ).trim();
      if (!videoId || playlistById.has(videoId)) continue;
      playlistById.set(videoId, item);
      if (uploadIds.length < MAX_FEED_ITEMS) {
        uploadIds.push(videoId);
      }
    }

    const uploadDays = summarizeUploadDays(allUploadDates);
    const channelStats: StoryYoutubeChannelStats = {
      ...channelStatsBase,
      uploadsIn12Months: uploads12m > 0 ? uploads12m : uploadDays.reduce((s, d) => s + d.count, 0),
    };

    const combinedIds = Array.from(
      new Set([...normalizedPinned, ...uploadIds]),
    );
    if (combinedIds.length === 0) {
      return { items: fallbackItems, uploadDays, channel: channelStats };
    }

    const videosParams = new URLSearchParams({
      part: "snippet,contentDetails,statistics",
      id: combinedIds.slice(0, 50).join(","),
      key: apiKey,
    });
    const videosPayload = await fetchYoutubeJson<{ items?: RawVideoItem[] }>(
      "videos",
      videosParams,
    );

    if (!videosPayload || !Array.isArray(videosPayload.items)) {
      return { items: fallbackItems, uploadDays, channel: channelStats };
    }

    const videoById = new Map<string, RawVideoItem>();
    for (const video of videosPayload.items) {
      const id = video.id?.trim();
      if (id) {
        videoById.set(id, video);
      }
    }

    const pinnedStories: StoryItem[] = [];
    for (const pinnedId of normalizedPinned) {
      const video = videoById.get(pinnedId);
      if (!video) continue;
      const mapped = mapVideoToStoryItem(video, true, playlistById.get(pinnedId));
      if (mapped) pinnedStories.push(mapped);
    }

    const latestStories: StoryItem[] = [];
    for (const uploadId of uploadIds) {
      if (pinnedSet.has(uploadId)) continue;
      const video = videoById.get(uploadId);
      if (!video) continue;
      const mapped = mapVideoToStoryItem(video, false, playlistById.get(uploadId));
      if (mapped) latestStories.push(mapped);
    }

    latestStories.sort((a, b) => {
      const aMs = a.dateISO ? Date.parse(a.dateISO) : NaN;
      const bMs = b.dateISO ? Date.parse(b.dateISO) : NaN;
      const safeA = Number.isFinite(aMs) ? aMs : 0;
      const safeB = Number.isFinite(bMs) ? bMs : 0;
      return safeB - safeA;
    });

    const merged = [...pinnedStories, ...latestStories].slice(0, MAX_FEED_ITEMS);
    return {
      items: merged.length > 0 ? merged : fallbackItems,
      uploadDays,
      channel: channelStats,
    };
  } catch {
    return {
      items: fallbackItems,
      uploadDays: fallbackDays,
      channel: fallbackChannel,
    };
  }
}

/**
 * Fetches pinned + latest YouTube uploads for the Passport Book YouTube spread.
 */
export async function getStoryYoutubeFeed(
  channelId: string = storyData.youtube.channelId,
  pinnedVideoIds: readonly string[] = storyData.youtube.pinnedVideoIds,
  manualItems: readonly StoryItem[] = storyData.youtube.manualItems,
): Promise<StoryItem[]> {
  const { items } = await getStoryYoutubeData(channelId, pinnedVideoIds, manualItems);
  return items;
}

export default getStoryYoutubeFeed;
