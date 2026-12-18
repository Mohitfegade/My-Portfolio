import "server-only";

import {
  consumptionData,
  type ConsumptionCreatorSource,
  type ConsumptionVideoSource,
} from "@/data/consumption";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const REVALIDATE_SECONDS = 21600;
const PLACEHOLDER_KEY = "PASTE_YOUR_KEY_HERE";

export type ResolvedConsumptionVideo = {
  id: string;
  url: string;
  videoId?: string;
  playlistId?: string;
  isPlaylist: boolean;
  title: string;
  channelTitle?: string;
  thumbnailUrl: string | null;
  durationLabel?: string;
};

export type ResolvedConsumptionCreator = {
  id: string;
  name: string;
  url: string;
  avatarUrl: string | null;
  ringColor: string;
  handle?: string;
};

export type ConsumptionFeedData = {
  videos: ResolvedConsumptionVideo[];
  podcasts: ResolvedConsumptionCreator[];
  music: ResolvedConsumptionCreator[];
  comedy: ResolvedConsumptionCreator[];
};

type ThumbnailMap = {
  medium?: { url?: string };
  high?: { url?: string };
  default?: { url?: string };
  maxres?: { url?: string };
};

type VideosListResponse = {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: ThumbnailMap;
    };
    contentDetails?: {
      duration?: string;
    };
  }>;
};

type PlaylistsListResponse = {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: ThumbnailMap;
    };
  }>;
};

type PlaylistItemsResponse = {
  items?: Array<{
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: ThumbnailMap;
      resourceId?: { videoId?: string };
    };
  }>;
};

type ChannelsListResponse = {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      customUrl?: string;
      thumbnails?: ThumbnailMap;
    };
  }>;
};

function resolveApiKey(): string | null {
  const raw = process.env.YOUTUBE_API_KEY?.trim();
  if (!raw || raw === PLACEHOLDER_KEY || raw.startsWith("PASTE_")) {
    return null;
  }
  return raw;
}

function pickThumb(thumbnails?: ThumbnailMap, preferMedium = false): string | null {
  if (preferMedium) {
    return (
      thumbnails?.medium?.url ??
      thumbnails?.high?.url ??
      thumbnails?.default?.url ??
      thumbnails?.maxres?.url ??
      null
    );
  }
  return (
    thumbnails?.medium?.url ??
    thumbnails?.maxres?.url ??
    thumbnails?.high?.url ??
    thumbnails?.default?.url ??
    null
  );
}

function parseIsoDuration(iso?: string): string | undefined {
  if (!iso) return undefined;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return undefined;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  if (h === 0 && m === 0 && s === 0) return undefined;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

async function fetchYoutubeJson<T>(
  endpoint: string,
  params: Record<string, string>,
  apiKey: string,
): Promise<T | null> {
  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  url.searchParams.set("key", apiKey);

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function fallbackVideo(src: ConsumptionVideoSource): ResolvedConsumptionVideo {
  return {
    id: src.id,
    url: src.url,
    videoId: src.videoId,
    playlistId: src.playlistId,
    isPlaylist: src.isPlaylist,
    title: src.fallbackTitle,
    thumbnailUrl: src.videoId
      ? `https://i.ytimg.com/vi/${src.videoId}/mqdefault.jpg`
      : null,
  };
}

function fallbackCreator(src: ConsumptionCreatorSource): ResolvedConsumptionCreator {
  return {
    id: src.id,
    name: src.name,
    url: src.url,
    avatarUrl: null,
    ringColor: src.ringColor,
    handle: src.handle,
  };
}

async function resolveVideos(
  sources: ConsumptionVideoSource[],
  apiKey: string | null,
): Promise<ResolvedConsumptionVideo[]> {
  if (!apiKey) {
    return sources.map(fallbackVideo);
  }

  const videoIds = Array.from(
    new Set(sources.map((s) => s.videoId).filter((v): v is string => Boolean(v))),
  );
  const playlistIds = Array.from(
    new Set(
      sources
        .filter((s) => s.isPlaylist && s.playlistId)
        .map((s) => s.playlistId!),
    ),
  );

  const [videosRes, playlistsRes, ...playlistFirstItems] = await Promise.all([
    videoIds.length > 0
      ? fetchYoutubeJson<VideosListResponse>(
          "videos",
          { part: "snippet,contentDetails", id: videoIds.join(",") },
          apiKey,
        )
      : Promise.resolve(null),
    playlistIds.length > 0
      ? fetchYoutubeJson<PlaylistsListResponse>(
          "playlists",
          { part: "snippet", id: playlistIds.join(",") },
          apiKey,
        )
      : Promise.resolve(null),
    ...sources
      .filter((s) => s.isPlaylist && !s.videoId && s.playlistId)
      .map(async (s) => ({
        playlistId: s.playlistId!,
        data: await fetchYoutubeJson<PlaylistItemsResponse>(
          "playlistItems",
          { part: "snippet", playlistId: s.playlistId!, maxResults: "1" },
          apiKey,
        ),
      })),
  ]);

  const videoById = new Map<
    string,
    NonNullable<VideosListResponse["items"]>[number]
  >();
  for (const item of videosRes?.items ?? []) {
    if (item.id) videoById.set(item.id, item);
  }

  const playlistById = new Map<
    string,
    NonNullable<PlaylistsListResponse["items"]>[number]
  >();
  for (const item of playlistsRes?.items ?? []) {
    if (item.id) playlistById.set(item.id, item);
  }

  const firstItemByPlaylistId = new Map<
    string,
    NonNullable<PlaylistItemsResponse["items"]>[number]
  >();
  for (const entry of playlistFirstItems) {
    const first = entry.data?.items?.[0];
    if (first) firstItemByPlaylistId.set(entry.playlistId, first);
  }

  return sources.map((src) => {
    const plMeta = src.playlistId ? playlistById.get(src.playlistId) : undefined;
    const plFirst = src.playlistId
      ? firstItemByPlaylistId.get(src.playlistId)
      : undefined;
    const resolvedVideoId =
      src.videoId ?? plFirst?.snippet?.resourceId?.videoId ?? undefined;
    const vMeta = src.videoId ? videoById.get(src.videoId) : undefined;

    const title =
      (src.isPlaylist ? plMeta?.snippet?.title : undefined) ??
      vMeta?.snippet?.title ??
      plFirst?.snippet?.title ??
      src.fallbackTitle;

    const thumbnailUrl =
      pickThumb(vMeta?.snippet?.thumbnails) ??
      pickThumb(plMeta?.snippet?.thumbnails) ??
      pickThumb(plFirst?.snippet?.thumbnails) ??
      (resolvedVideoId
        ? `https://i.ytimg.com/vi/${resolvedVideoId}/mqdefault.jpg`
        : null);

    return {
      id: src.id,
      url: src.url,
      videoId: resolvedVideoId,
      playlistId: src.playlistId,
      isPlaylist: src.isPlaylist,
      title,
      channelTitle:
        vMeta?.snippet?.channelTitle ??
        plMeta?.snippet?.channelTitle ??
        plFirst?.snippet?.channelTitle,
      thumbnailUrl,
      durationLabel: parseIsoDuration(vMeta?.contentDetails?.duration),
    };
  });
}

async function resolveCreatorsByIds(
  sources: ConsumptionCreatorSource[],
  apiKey: string | null,
): Promise<ResolvedConsumptionCreator[]> {
  if (!apiKey) return sources.map(fallbackCreator);

  const ids = sources
    .map((s) => s.channelId)
    .filter((id): id is string => Boolean(id));
  if (ids.length === 0) return sources.map(fallbackCreator);

  const res = await fetchYoutubeJson<ChannelsListResponse>(
    "channels",
    { part: "snippet", id: ids.join(",") },
    apiKey,
  );
  const byId = new Map<string, NonNullable<ChannelsListResponse["items"]>[number]>();
  for (const item of res?.items ?? []) {
    if (item.id) byId.set(item.id, item);
  }

  return sources.map((src) => {
    const ch = src.channelId ? byId.get(src.channelId) : undefined;
    return {
      id: src.id,
      name: src.name,
      url: src.url,
      avatarUrl: pickThumb(ch?.snippet?.thumbnails, true),
      ringColor: src.ringColor,
      handle: ch?.snippet?.customUrl ?? src.handle,
    };
  });
}

async function resolveCreatorsByHandles(
  sources: ConsumptionCreatorSource[],
  apiKey: string | null,
): Promise<ResolvedConsumptionCreator[]> {
  if (!apiKey) return sources.map(fallbackCreator);

  return Promise.all(
    sources.map(async (src) => {
      if (!src.handle) return fallbackCreator(src);
      const res = await fetchYoutubeJson<ChannelsListResponse>(
        "channels",
        { part: "snippet", forHandle: src.handle },
        apiKey,
      );
      const ch = res?.items?.[0];
      return {
        id: src.id,
        name: src.name,
        url: src.url,
        avatarUrl: pickThumb(ch?.snippet?.thumbnails, true),
        ringColor: src.ringColor,
        handle: ch?.snippet?.customUrl ?? src.handle,
      };
    }),
  );
}

export async function getConsumptionData(): Promise<ConsumptionFeedData> {
  const apiKey = resolveApiKey();

  const [videos, podcasts, music, comedy] = await Promise.all([
    resolveVideos(consumptionData.videos, apiKey),
    resolveCreatorsByHandles(consumptionData.podcasts, apiKey),
    resolveCreatorsByIds(consumptionData.music, apiKey),
    resolveCreatorsByHandles(consumptionData.comedy, apiKey),
  ]);

  return { videos, podcasts, music, comedy };
}
