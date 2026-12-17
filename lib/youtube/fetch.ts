import snapshotData from "@/data/youtube-snapshot.json";
import { isTodo } from "@/lib/todo";
import {
  deriveYoutubeData,
  getTwelveMonthsAgo,
  type RawYoutubeChannelItem,
  type RawYoutubePlaylistItem,
  type RawYoutubeVideoItem,
} from "./derive";
import type { YoutubeData } from "./types";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const PLACEHOLDER_API_KEY = "PASTE_YOUR_KEY_HERE";
const REVALIDATE_SECONDS = 21600; // 6 hours
const MAX_PLAYLIST_PAGES = 4;
const VIDEO_BATCH_SIZE = 50;

function getSnapshotFallback(): YoutubeData {
  return {
    ...(snapshotData as YoutubeData),
    isSnapshot: true,
  };
}

function resolveValidApiKey(): string | null {
  const raw = process.env.YOUTUBE_API_KEY?.trim();
  if (!raw || raw === PLACEHOLDER_API_KEY) {
    return null;
  }
  return raw;
}

async function fetchYoutubeJson<T>(
  endpoint: string,
  params: URLSearchParams
): Promise<T | null> {
  const response = await fetch(`${YOUTUBE_API_BASE}/${endpoint}?${params.toString()}`, {
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (!response.ok) {
    return null;
  }
  return (await response.json()) as T;
}

async function fetchRecentUploadsPlaylistItems(
  uploadsPlaylistId: string,
  apiKey: string,
  cutoffMs: number
): Promise<RawYoutubePlaylistItem[] | null> {
  const items: RawYoutubePlaylistItem[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_PLAYLIST_PAGES; page++) {
    const params = new URLSearchParams({
      part: "snippet,contentDetails",
      playlistId: uploadsPlaylistId,
      maxResults: String(VIDEO_BATCH_SIZE),
      key: apiKey,
    });
    if (pageToken) {
      params.set("pageToken", pageToken);
    }

    const payload = await fetchYoutubeJson<{
      items?: RawYoutubePlaylistItem[];
      nextPageToken?: string;
    }>("playlistItems", params);

    if (!payload || !Array.isArray(payload.items)) {
      return null;
    }

    items.push(...payload.items);

    const reachedOlderThanWindow = payload.items.some((item) => {
      const publishedAt =
        item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt;
      if (!publishedAt) return false;
      const ms = Date.parse(publishedAt);
      return Number.isFinite(ms) && ms < cutoffMs;
    });

    if (
      !payload.nextPageToken ||
      reachedOlderThanWindow ||
      payload.items.length === 0
    ) {
      break;
    }

    pageToken = payload.nextPageToken;
  }

  return items;
}

async function fetchVideoDetailsBatched(
  playlistItems: readonly RawYoutubePlaylistItem[],
  apiKey: string
): Promise<RawYoutubeVideoItem[] | null> {
  const uniqueIds: string[] = [];
  const seen = new Set<string>();

  for (const item of playlistItems) {
    const id = (
      item.contentDetails?.videoId ||
      item.snippet?.resourceId?.videoId ||
      ""
    ).trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      uniqueIds.push(id);
    }
  }

  if (uniqueIds.length === 0) {
    return [];
  }

  const videos: RawYoutubeVideoItem[] = [];
  for (let i = 0; i < uniqueIds.length; i += VIDEO_BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + VIDEO_BATCH_SIZE);
    const params = new URLSearchParams({
      part: "statistics,contentDetails,snippet",
      id: batch.join(","),
      key: apiKey,
    });

    const payload = await fetchYoutubeJson<{ items?: RawYoutubeVideoItem[] }>(
      "videos",
      params
    );
    if (!payload || !Array.isArray(payload.items)) {
      return null;
    }
    videos.push(...payload.items);
  }

  return videos;
}

/**
 * Fetches YouTube channel & upload telemetry from YouTube Data API v3 on the server.
 * Falls back silently to the committed snapshot if the API key is missing/placeholder,
 * inputs are unfinished (`TODO`), or any network/API error occurs.
 */
export async function getYoutubeData(
  handle: string,
  channelId?: string
): Promise<YoutubeData> {
  const apiKey = resolveValidApiKey();
  if (!apiKey) {
    return getSnapshotFallback();
  }

  const trimmedHandle = typeof handle === "string" ? handle.trim() : "";
  const trimmedChannelId =
    typeof channelId === "string" ? channelId.trim() : "";
  const hasValidHandle = Boolean(trimmedHandle) && !isTodo(trimmedHandle);
  const hasValidChannelId =
    Boolean(trimmedChannelId) && !isTodo(trimmedChannelId);

  if (!hasValidHandle && !hasValidChannelId) {
    return getSnapshotFallback();
  }

  const now = new Date();

  try {
    const channelParams = new URLSearchParams({
      part: "snippet,statistics,contentDetails",
      key: apiKey,
    });
    if (hasValidChannelId) {
      channelParams.set("id", trimmedChannelId);
    } else {
      channelParams.set("forHandle", trimmedHandle);
    }

    const channelPayload = await fetchYoutubeJson<{
      items?: RawYoutubeChannelItem[];
    }>("channels", channelParams);

    const channel = channelPayload?.items?.[0];
    if (!channel || !channel.id) {
      return getSnapshotFallback();
    }

    const uploadsPlaylistId =
      channel.contentDetails?.relatedPlaylists?.uploads?.trim();
    const cutoffMs = getTwelveMonthsAgo(now).getTime();

    let playlistItems: RawYoutubePlaylistItem[] = [];
    if (uploadsPlaylistId) {
      const fetchedItems = await fetchRecentUploadsPlaylistItems(
        uploadsPlaylistId,
        apiKey,
        cutoffMs
      );
      if (!fetchedItems) {
        return getSnapshotFallback();
      }
      playlistItems = fetchedItems;
    }

    const videoItems = await fetchVideoDetailsBatched(playlistItems, apiKey);
    if (!videoItems) {
      return getSnapshotFallback();
    }

    return deriveYoutubeData({
      channel,
      playlistItems,
      videoItems,
      handle: trimmedHandle,
      channelId: trimmedChannelId,
      fetchedAt: now.toISOString(),
      isSnapshot: false,
    });
  } catch {
    return getSnapshotFallback();
  }
}

export default getYoutubeData;
