import crypto from "node:crypto";
import { getAllStoryItemIds, storyData } from "@/data/story";
import { getRoadmapIds } from "@/data/roadmap";
import { getStoryYoutubeFeed } from "@/lib/story/youtubeFeed";
import { isTodo } from "@/lib/todo";
import type { StampInfo, StampsApi } from "@/lib/story/types";

const MAX_ITEM_ID_LENGTH = 80;
const ITEM_ID_REGEX = /^[a-zA-Z0-9_-][a-zA-Z0-9._:-]{0,79}$/;

const WRITE_LIMIT_MAX = 40;
const WRITE_WINDOW_SECONDS = 60;
const VIDS_PER_IP_ITEM_MAX = 3;
const VIDS_WINDOW_SECONDS = 86_400;

interface StampsConfig {
  url: string;
  token: string;
  salt: string;
}

type RedisCommandArg = string | number;
type RedisCommand = RedisCommandArg[];

interface UpstashCommandResponse<T = unknown> {
  result?: T;
  error?: string;
}

export type RateLimitResult =
  | { limited: false }
  | { limited: true; retryAfterSec: number };

export type SetStampResult =
  | { ok: true; stamp: StampInfo }
  | { ok: false; reason: "not_configured" }
  | { ok: false; reason: "rate_limited"; retryAfterSec: number };

function isMissingOrPlaceholder(value: string | undefined): boolean {
  if (typeof value !== "string") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (isTodo(trimmed)) return true;

  const upper = trimmed.toUpperCase();
  const lower = trimmed.toLowerCase();
  return (
    upper.includes("PASTE_") ||
    upper.includes("TODO") ||
    lower.includes("your_")
  );
}

function getStampsConfig(): StampsConfig | null {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL;
  const rawToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const rawSalt = process.env.STORY_SALT;

  if (
    isMissingOrPlaceholder(rawUrl) ||
    isMissingOrPlaceholder(rawToken) ||
    isMissingOrPlaceholder(rawSalt)
  ) {
    return null;
  }

  const url = rawUrl!.trim().replace(/\/+$/, "");
  const token = rawToken!.trim();
  const salt = rawSalt!.trim();

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
  } catch {
    return null;
  }

  return { url, token, salt };
}

/** Returns true when Upstash Redis credentials and salt are configured and non-placeholder. */
export function isStampsConfigured(): boolean {
  return getStampsConfig() !== null;
}

async function getValidItemIds(): Promise<Set<string>> {
  const valid = new Set<string>([...getAllStoryItemIds(), ...getRoadmapIds()]);
  for (const vid of storyData.youtube.pinnedVideoIds) {
    if (vid && !isTodo(vid)) {
      valid.add(`yt-${vid.trim()}`);
    }
  }
  try {
    const ytItems = await getStoryYoutubeFeed();
    for (const item of ytItems) {
      if (item.id) valid.add(item.id);
    }
  } catch {
    // Ignore YouTube fetch errors during stamp validation
  }
  return valid;
}

/** Validates a story or roadmap item ID against known IDs, max length, and safe characters. */
export async function isValidStampItemId(id: unknown): Promise<boolean> {
  if (typeof id !== "string") return false;
  if (id.length === 0 || id.length > MAX_ITEM_ID_LENGTH) return false;
  if (!ITEM_ID_REGEX.test(id)) return false;
  const validSet = await getValidItemIds();
  return validSet.has(id);
}

/** Filters a list of candidate IDs to only valid known story/roadmap IDs. */
export async function filterValidStampItemIds(ids: readonly string[]): Promise<string[]> {
  const validSet = await getValidItemIds();
  return ids.filter(
    (id) =>
      id.length > 0 &&
      id.length <= MAX_ITEM_ID_LENGTH &&
      ITEM_ID_REGEX.test(id) &&
      validSet.has(id),
  );
}

function hashVisitorIp(ip: string, salt: string): string {
  return crypto.createHash("sha256").update(`${ip}:${salt}`).digest("hex");
}

async function redisCommand<T = unknown>(
  config: StampsConfig,
  command: RedisCommand,
): Promise<T> {
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Upstash Redis request failed (${response.status})`);
  }

  const payload = (await response.json()) as UpstashCommandResponse<T>;
  if (payload.error) {
    throw new Error("Upstash Redis command error");
  }

  return payload.result as T;
}

async function redisPipeline(
  config: StampsConfig,
  commands: RedisCommand[],
): Promise<unknown[]> {
  if (commands.length === 0) return [];

  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Upstash Redis pipeline failed (${response.status})`);
  }

  const payload = (await response.json()) as UpstashCommandResponse[];
  if (!Array.isArray(payload) || payload.length !== commands.length) {
    throw new Error("Unexpected Upstash Redis pipeline response");
  }

  return payload.map((entry) => {
    if (entry.error) {
      throw new Error("Upstash Redis pipeline command error");
    }
    return entry.result;
  });
}

function toNonNegativeInt(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

async function checkWriteRateLimits(
  config: StampsConfig,
  ipHash: string,
  itemId: string,
  visitorId: string,
): Promise<RateLimitResult> {
  // 1. Global per-hashed-IP write rate limit: max 40 writes per 60s.
  const writeKey = `rl:write:${ipHash}`;
  const [rawWriteCount, rawWriteTtl] = await redisPipeline(config, [
    ["INCR", writeKey],
    ["TTL", writeKey],
  ]);

  const writeCount = toNonNegativeInt(rawWriteCount);
  const writeTtl = Number(rawWriteTtl ?? -1);
  let writeRetryAfter = writeTtl > 0 ? Math.ceil(writeTtl) : WRITE_WINDOW_SECONDS;

  if (writeCount === 1 || writeTtl < 0) {
    await redisCommand(config, ["EXPIRE", writeKey, WRITE_WINDOW_SECONDS]);
    writeRetryAfter = WRITE_WINDOW_SECONDS;
  }

  if (writeCount > WRITE_LIMIT_MAX) {
    return { limited: true, retryAfterSec: writeRetryAfter };
  }

  // 2. Per-hashed-IP per-item distinct visitor ID limit: max 3 per 24h.
  const vidsKey = `rl:vids:${ipHash}:${itemId}`;
  const [rawAdded, rawCard, rawVidsTtl] = await redisPipeline(config, [
    ["SADD", vidsKey, visitorId],
    ["SCARD", vidsKey],
    ["TTL", vidsKey],
  ]);

  const added = toNonNegativeInt(rawAdded);
  const distinctVids = toNonNegativeInt(rawCard);
  const vidsTtl = Number(rawVidsTtl ?? -1);
  let vidsRetryAfter = vidsTtl > 0 ? Math.ceil(vidsTtl) : VIDS_WINDOW_SECONDS;

  if (vidsTtl < 0) {
    await redisCommand(config, ["EXPIRE", vidsKey, VIDS_WINDOW_SECONDS]);
    vidsRetryAfter = VIDS_WINDOW_SECONDS;
  }

  if (added === 1 && distinctVids > VIDS_PER_IP_ITEM_MAX) {
    // Roll back the excess visitor ID so the existing 3 visitor IDs are not locked out.
    await redisCommand(config, ["SREM", vidsKey, visitorId]);
    return { limited: true, retryAfterSec: vidsRetryAfter };
  }

  return { limited: false };
}

/** Fetches stamp counts and whether the current visitor has stamped each requested item. */
export async function getStamps(
  itemIds: string[],
  visitorId: string | null,
): Promise<StampsApi> {
  const config = getStampsConfig();
  if (!config) {
    return { enabled: false, stamps: {} };
  }

  const uniqueIds = Array.from(
    new Set(await filterValidStampItemIds(itemIds)),
  );
  if (uniqueIds.length === 0) {
    return { enabled: true, stamps: {} };
  }

  const commands: RedisCommand[] = [];
  for (const id of uniqueIds) {
    const key = `stamps:${id}`;
    commands.push(["SCARD", key]);
    if (visitorId) {
      commands.push(["SISMEMBER", key, visitorId]);
    }
  }

  const results = await redisPipeline(config, commands);
  const stamps: Record<string, StampInfo> = {};
  const stride = visitorId ? 2 : 1;

  for (let i = 0; i < uniqueIds.length; i++) {
    const id = uniqueIds[i];
    const count = toNonNegativeInt(results[i * stride]);
    const mine = visitorId
      ? toNonNegativeInt(results[i * stride + 1]) === 1
      : false;
    stamps[id] = { count, mine };
  }

  return { enabled: true, stamps };
}

/** Adds or removes an anonymous visitor stamp for an item after enforcing rate limits. */
export async function setStamp(params: {
  itemId: string;
  on: boolean;
  visitorId: string;
  ip: string;
}): Promise<SetStampResult> {
  const config = getStampsConfig();
  if (!config) {
    return { ok: false, reason: "not_configured" };
  }

  const ipHash = hashVisitorIp(params.ip, config.salt);
  const rateLimit = await checkWriteRateLimits(
    config,
    ipHash,
    params.itemId,
    params.visitorId,
  );
  if (rateLimit.limited) {
    return {
      ok: false,
      reason: "rate_limited",
      retryAfterSec: rateLimit.retryAfterSec,
    };
  }

  const stampKey = `stamps:${params.itemId}`;
  const mutateCommand: RedisCommand = params.on
    ? ["SADD", stampKey, params.visitorId]
    : ["SREM", stampKey, params.visitorId];

  const [, rawCount] = await redisPipeline(config, [
    mutateCommand,
    ["SCARD", stampKey],
  ]);

  return {
    ok: true,
    stamp: {
      count: toNonNegativeInt(rawCount),
      mine: params.on,
    },
  };
}
