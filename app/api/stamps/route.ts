import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  filterValidStampItemIds,
  getStamps,
  isStampsConfigured,
  isValidStampItemId,
  setStamp,
} from "@/lib/story/stampsServer";
import type { StampInfo, StampsApi } from "@/lib/story/types";

export const dynamic = "force-dynamic";

const VISITOR_COOKIE_NAME = "lp_vid";
const MAX_IDS_PER_QUERY = 40;
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getValidVisitorId(request: NextRequest): string | null {
  const raw = request.cookies.get(VISITOR_COOKIE_NAME)?.value;
  if (!raw) return null;
  const trimmed = raw.trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

/** Returns stamp counts and visitor state for up to 40 valid story/roadmap item IDs. */
export async function GET(request: NextRequest) {
  if (!isStampsConfigured()) {
    const disabledBody: StampsApi = { enabled: false, stamps: {} };
    return NextResponse.json(disabledBody, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const idsParam = request.nextUrl.searchParams.get("ids") ?? "";
  const rawIds = idsParam
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (rawIds.length > MAX_IDS_PER_QUERY) {
    return NextResponse.json(
      { error: "Too many stamp ids (max 40)" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const validIds = await filterValidStampItemIds(rawIds);
  const visitorId = getValidVisitorId(request);

  try {
    const payload: StampsApi = await getStamps(validIds, visitorId);
    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load stamps" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

/** Toggles an anonymous visitor stamp for a validated story or roadmap item ID. */
export async function POST(request: NextRequest) {
  if (!isStampsConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Not configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof parsedBody !== "object" || parsedBody === null) {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id, on } = parsedBody as { id?: unknown; on?: unknown };
  if (typeof id !== "string" || !(await isValidStampItemId(id))) {
    return NextResponse.json(
      { ok: false, error: "Unknown or invalid item id" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof on !== "boolean") {
    return NextResponse.json(
      { ok: false, error: "Invalid stamp state" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const existingVisitorId = getValidVisitorId(request);
  const visitorId = existingVisitorId ?? crypto.randomUUID();
  const ip = getClientIp(request);

  try {
    const result = await setStamp({
      itemId: id,
      on,
      visitorId,
      ip,
    });

    if (!result.ok) {
      if (result.reason === "not_configured") {
        return NextResponse.json(
          { ok: false, error: "Not configured" },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      }

      return NextResponse.json(
        { ok: false, error: "Too many requests" },
        {
          status: 429,
          headers: {
            "Retry-After": String(result.retryAfterSec),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const body: { ok: true; stamp: StampInfo } = {
      ok: true,
      stamp: result.stamp,
    };

    const response = NextResponse.json(body, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });

    if (!existingVisitorId) {
      response.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: VISITOR_COOKIE_MAX_AGE,
        secure: process.env.NODE_ENV === "production",
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to update stamp" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
