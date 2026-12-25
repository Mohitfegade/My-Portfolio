import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_TRACKED_IPS = 500;
const MAX_BODY_BYTES = 64 * 1024;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();

function getClientIp(request: NextRequest): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function checkRateLimit(ip: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
  const existing = rateLimitStore.get(ip);

  if (!existing || now >= existing.resetAt) {
    if (rateLimitStore.size >= MAX_TRACKED_IPS) {
      for (const [key, bucket] of rateLimitStore) {
        if (now >= bucket.resetAt) {
          rateLimitStore.delete(key);
        }
      }
      if (rateLimitStore.size >= MAX_TRACKED_IPS) {
        const oldestKey = rateLimitStore.keys().next().value;
        if (oldestKey !== undefined) {
          rateLimitStore.delete(oldestKey);
        }
      }
    }

    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function sanitizeDirective(raw: unknown): string {
  if (typeof raw !== "string") return "unknown";
  // Strip any directive arguments/URLs — keep only the bare directive token.
  const token = raw.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const cleaned = token.replace(/[^a-z0-9-]/g, "").slice(0, 64);
  return cleaned || "unknown";
}

function summarizePayload(payload: unknown): {
  format: "csp-report" | "reports+json" | "unknown";
  count: number;
  directives: Record<string, number>;
} {
  const directives: Record<string, number> = {};
  const bump = (rawDirective: unknown) => {
    const name = sanitizeDirective(rawDirective);
    directives[name] = (directives[name] ?? 0) + 1;
  };

  if (Array.isArray(payload)) {
    let count = 0;
    for (const entry of payload) {
      if (entry && typeof entry === "object") {
        const record = entry as Record<string, unknown>;
        if (record.type === "csp-violation" || record.body) {
          const body =
            record.body && typeof record.body === "object"
              ? (record.body as Record<string, unknown>)
              : {};
          bump(body.effectiveDirective ?? body.violatedDirective ?? body["effective-directive"]);
          count += 1;
        }
      }
    }
    return { format: "reports+json", count, directives };
  }

  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const legacy = record["csp-report"];
    if (legacy && typeof legacy === "object") {
      const report = legacy as Record<string, unknown>;
      bump(report["effective-directive"] ?? report["violated-directive"]);
      return { format: "csp-report", count: 1, directives };
    }
  }

  return { format: "unknown", count: 0, directives };
}

function shouldLogReports(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.CSP_REPORT_LOG === "1";
}

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);

  if (!limit.allowed) {
    return new NextResponse(null, {
      status: 429,
      headers: {
        ...NO_STORE_HEADERS,
        "Retry-After": String(limit.retryAfterSec),
      },
    });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return new NextResponse(null, { status: 400, headers: NO_STORE_HEADERS });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return new NextResponse(null, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
    return new NextResponse(null, { status: 400, headers: NO_STORE_HEADERS });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return new NextResponse(null, { status: 400, headers: NO_STORE_HEADERS });
  }

  const summary = summarizePayload(parsed);

  if (shouldLogReports()) {
    console.info("[csp-report]", summary);
  }

  return new NextResponse(null, { status: 204, headers: NO_STORE_HEADERS });
}
