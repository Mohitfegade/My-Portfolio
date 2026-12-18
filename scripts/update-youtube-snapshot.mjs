import fs from "node:fs";
import path from "node:path";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const PLACEHOLDER_KEY = "PASTE_YOUR_KEY_HERE";
const STATS_CONFIG_PATH = path.join(process.cwd(), "data", "stats.ts");
const SNAPSHOT_PATH = path.join(
  process.cwd(),
  "data",
  "youtube-snapshot.json",
);
const MAX_PLAYLIST_PAGES = 4;
const VIDEO_BATCH_SIZE = 50;

function isTodo(value) {
  if (typeof value !== "string") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^TODO(?:\b|:|$)/i.test(trimmed);
}

function sanitizeMessage(message, apiKey) {
  let safe = String(message || "Unknown error");
  if (apiKey) {
    safe = safe.split(apiKey).join("[REDACTED]");
  }
  return safe.replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]");
}

function stripCommentsPreservingStrings(source) {
  let out = "";
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (inSingle || inDouble || inTemplate) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) {
        out += next;
        i += 1;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === "`") inTemplate = false;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i += 1;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inTemplate = true;
    out += ch;
  }

  return out;
}

function extractPlatformBlock(source, platformId) {
  const clean = stripCommentsPreservingStrings(source);
  const panelsIdx = clean.indexOf("panels:");
  const searchArea = panelsIdx !== -1 ? clean.slice(panelsIdx) : clean;
  const idPattern = new RegExp(`(?:^|[\\s,{])id\\s*:\\s*["']${platformId}["']`);
  const match = idPattern.exec(searchArea);
  if (!match) return null;
  const matchIndex = (panelsIdx !== -1 ? panelsIdx : 0) + match.index;

  let start = -1;
  let depth = 0;
  for (let i = matchIndex; i >= 0; i -= 1) {
    const ch = clean[i];
    if (ch === "}") depth += 1;
    else if (ch === "{") {
      if (depth === 0) {
        start = i;
        break;
      }
      depth -= 1;
    }
  }
  if (start === -1) return null;

  let end = -1;
  depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  for (let i = start; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inSingle || inDouble || inTemplate) {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === "`") inTemplate = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inTemplate = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }

  return end === -1 ? null : clean.slice(start, end);
}

function extractStringField(block, fieldName) {
  if (!block) return "";
  const regex = new RegExp(
    `(?:^|[\\s,{])${fieldName}\\s*:\\s*(["'])((?:\\\\.|(?!\\1).)*)\\1`,
  );
  const match = regex.exec(block);
  return match ? match[2].trim() : "";
}

function readYoutubeConfig() {
  if (!fs.existsSync(STATS_CONFIG_PATH)) {
    return { handle: "", channelId: "" };
  }
  const raw = fs.readFileSync(STATS_CONFIG_PATH, "utf8");
  const block = extractPlatformBlock(raw, "youtube");
  return {
    handle: extractStringField(block, "handle"),
    channelId: extractStringField(block, "channelId"),
  };
}

function parseIsoDurationSeconds(iso) {
  if (!iso || typeof iso !== "string") return 0;
  const trimmed = iso.trim();
  if (!trimmed) return 0;

  const match =
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(
      trimmed,
    );
  if (!match) return 0;

  const [, daysStr, hoursStr, minutesStr, secondsStr] = match;
  if (!daysStr && !hoursStr && !minutesStr && !secondsStr) {
    return 0;
  }

  const total =
    Number(daysStr ?? 0) * 86400 +
    Number(hoursStr ?? 0) * 3600 +
    Number(minutesStr ?? 0) * 60 +
    Number(secondsStr ?? 0);
  return Number.isFinite(total) && total >= 0 ? Math.round(total) : 0;
}

function getTwelveMonthsAgo(now) {
  const cutoff = new Date(now.getTime());
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  return cutoff;
}

function parseStatCount(value) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n);
}

function pickThumbnailUrl(thumbnails) {
  return (
    thumbnails?.medium?.url ??
    thumbnails?.high?.url ??
    thumbnails?.standard?.url ??
    thumbnails?.maxres?.url ??
    thumbnails?.default?.url ??
    ""
  );
}

function normalizeHandle(handle) {
  const trimmed = handle.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

async function youtubeGet(resource, params, apiKey) {
  const url = new URL(`${YOUTUBE_API_BASE}/${resource}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, String(v));
    }
  }
  url.searchParams.set("key", apiKey);

  let response;
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": "msf-portfolio-snapshot/1.0",
      },
    });
  } catch (err) {
    throw new Error(
      `YouTube API request failed for ${resource}: ${sanitizeMessage(err?.message, apiKey)}`,
    );
  }

  if (!response.ok) {
    throw new Error(
      `YouTube API ${resource} responded with status ${response.status}`,
    );
  }

  return response.json();
}

async function fetchRecentUploadsPlaylistItems(
  uploadsPlaylistId,
  apiKey,
  cutoffMs,
) {
  const items = [];
  let pageToken;

  for (let page = 0; page < MAX_PLAYLIST_PAGES; page += 1) {
    const payload = await youtubeGet(
      "playlistItems",
      {
        part: "snippet,contentDetails",
        playlistId: uploadsPlaylistId,
        maxResults: VIDEO_BATCH_SIZE,
        pageToken,
      },
      apiKey,
    );

    if (!payload || !Array.isArray(payload.items)) {
      throw new Error("YouTube API playlistItems response missing items array");
    }

    items.push(...payload.items);

    const reachedOlderThanWindow = payload.items.some((item) => {
      const publishedAt =
        item?.contentDetails?.videoPublishedAt || item?.snippet?.publishedAt;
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

async function fetchVideoDetailsBatched(playlistItems, apiKey) {
  const uniqueIds = [];
  const seen = new Set();

  for (const item of playlistItems) {
    const id = (
      item?.contentDetails?.videoId ||
      item?.snippet?.resourceId?.videoId ||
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

  const videos = [];
  for (let i = 0; i < uniqueIds.length; i += VIDEO_BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + VIDEO_BATCH_SIZE);
    const payload = await youtubeGet(
      "videos",
      {
        part: "statistics,contentDetails,snippet",
        id: batch.join(","),
      },
      apiKey,
    );

    if (!payload || !Array.isArray(payload.items)) {
      throw new Error("YouTube API videos response missing items array");
    }

    videos.push(...payload.items);
  }

  return videos;
}

function buildUploads(playlistItems, videoItems) {
  const videoById = new Map();
  for (const video of videoItems) {
    const id = video?.id?.trim();
    if (id) videoById.set(id, video);
  }

  const seenIds = new Set();
  const uploads = [];

  for (const item of playlistItems) {
    const id = (
      item?.contentDetails?.videoId ||
      item?.snippet?.resourceId?.videoId ||
      ""
    ).trim();
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const video = videoById.get(id);
    const publishedAt =
      video?.snippet?.publishedAt ||
      item?.contentDetails?.videoPublishedAt ||
      item?.snippet?.publishedAt ||
      "";
    const title = video?.snippet?.title || item?.snippet?.title || "";
    const thumbUrl = pickThumbnailUrl(
      video?.snippet?.thumbnails ?? item?.snippet?.thumbnails,
    );
    const views = parseStatCount(video?.statistics?.viewCount);
    const durationSec = parseIsoDurationSeconds(
      video?.contentDetails?.duration ?? "",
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

function buildUploadDays(uploads, now) {
  const cutoffMs = getTwelveMonthsAgo(now).getTime();
  const countsByDate = new Map();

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

function deriveYoutubeSnapshot({
  channel,
  playlistItems,
  videoItems,
  handle,
  channelId,
  now,
}) {
  const fetchedAt = now.toISOString();
  const rawHandle =
    !isTodo(handle) && handle.trim()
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
  const uploadDays = buildUploadDays(uploads, now);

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
    isSnapshot: true,
  };
}

async function main() {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey || apiKey === PLACEHOLDER_KEY || isTodo(apiKey)) {
    console.log(
      "No valid YOUTUBE_API_KEY provided; skipping YouTube snapshot refresh.",
    );
    return;
  }

  const { handle, channelId } = readYoutubeConfig();
  const hasChannelId = !isTodo(channelId);
  const hasHandle = !isTodo(handle);

  if (!hasChannelId && !hasHandle) {
    console.log(
      "No valid YouTube channelId or handle configured in data/stats.ts; skipping snapshot refresh.",
    );
    return;
  }

  const channelParams = {
    part: "snippet,statistics,contentDetails",
    ...(hasChannelId ? { id: channelId } : { forHandle: handle }),
  };

  const channelPayload = await youtubeGet("channels", channelParams, apiKey);
  const channel = channelPayload?.items?.[0];
  if (!channel?.id) {
    throw new Error("YouTube channel lookup returned no matching channel");
  }

  const now = new Date();
  const uploadsPlaylistId =
    channel.contentDetails?.relatedPlaylists?.uploads?.trim() || "";
  const cutoffMs = getTwelveMonthsAgo(now).getTime();

  const playlistItems = uploadsPlaylistId
    ? await fetchRecentUploadsPlaylistItems(uploadsPlaylistId, apiKey, cutoffMs)
    : [];
  const videoItems = await fetchVideoDetailsBatched(playlistItems, apiKey);

  const snapshot = deriveYoutubeSnapshot({
    channel,
    playlistItems,
    videoItems,
    handle,
    channelId,
    now,
  });

  fs.writeFileSync(
    SNAPSHOT_PATH,
    `${JSON.stringify(snapshot, null, 2)}\n`,
    "utf8",
  );
  console.log(
    `Updated YouTube snapshot for ${snapshot.handle || snapshot.channelId}.`,
  );
}

main().catch((error) => {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  console.error(
    "Failed to refresh YouTube snapshot:",
    sanitizeMessage(error?.message, apiKey),
  );
  process.exit(1);
});
