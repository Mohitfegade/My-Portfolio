const TRACKING_PARAMS = new Set([
  "igsh",
  "igshid",
  "si",
  "feature",
  "fbclid",
  "gclid",
]);

const YOUTUBE_REDIRECT_HOSTS = /^(?:www\.|m\.)?youtube\.com$/i;

function isTrackingParam(name: string): boolean {
  const lower = name.toLowerCase();
  return TRACKING_PARAMS.has(lower) || lower.startsWith("utm_");
}

function stripTrackingParams(url: URL): URL {
  const keysToDelete: string[] = [];
  for (const key of url.searchParams.keys()) {
    if (isTrackingParam(key)) {
      keysToDelete.push(key);
    }
  }
  for (const key of keysToDelete) {
    url.searchParams.delete(key);
  }
  return url;
}

function unwrapYouTubeRedirect(url: URL): URL {
  if (
    !YOUTUBE_REDIRECT_HOSTS.test(url.hostname) ||
    url.pathname !== "/redirect"
  ) {
    return url;
  }

  const target = url.searchParams.get("q");
  if (!target) {
    return url;
  }

  try {
    const unwrapped = new URL(target);
    if (unwrapped.protocol === "http:" || unwrapped.protocol === "https:") {
      return unwrapped;
    }
  } catch {
    // Keep original URL if `q` is not a valid absolute URL.
  }

  return url;
}

/**
 * Normalizes a social URL by unwrapping YouTube redirect links and removing
 * common tracking query parameters (`igsh`, `igshid`, `utm_*`, `si`,
 * `feature`, `fbclid`, `gclid`). Leaves `"TODO"` placeholders unchanged.
 */
export function cleanSocialUrl(raw: string): string {
  if (raw === "TODO") {
    return "TODO";
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return raw;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return raw;
  }

  const unwrapped = unwrapYouTubeRedirect(parsed);
  return stripTrackingParams(unwrapped).toString();
}
