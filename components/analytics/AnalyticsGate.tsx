"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/**
 * Cookieless Vercel Analytics & Speed Insights gate.
 * Renders nothing (zero runtime overhead, no scripts) outside production
 * or unless NEXT_PUBLIC_ANALYTICS is explicitly set to "on".
 */
export default function AnalyticsGate() {
  if (
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ANALYTICS !== "on"
  ) {
    return null;
  }

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
