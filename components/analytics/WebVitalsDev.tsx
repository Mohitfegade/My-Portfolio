"use client";

import { useReportWebVitals } from "next/web-vitals";

type WebVitalMetric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

const TRACKED_VITALS = new Set(["CLS", "LCP", "INP", "FCP", "TTFB"]);

function formatValue(name: string, value: number): string {
  if (name === "CLS") return value.toFixed(4);
  return `${Math.round(value)} ms`;
}

// Stable module-level callback reference prevents duplicate reports in Next.js.
function logWebVital(metric: WebVitalMetric) {
  if (!TRACKED_VITALS.has(metric.name)) return;
  const formatted = formatValue(metric.name, metric.value);
  const rating = "rating" in metric && metric.rating ? ` (${metric.rating})` : "";
  console.log(`[web-vitals] ${metric.name}: ${formatted}${rating}`, metric);
}

function WebVitalsReporter() {
  useReportWebVitals(logWebVital);
  return null;
}

/**
 * Logs Core Web Vitals (CLS, LCP, INP, FCP, TTFB) to the console in
 * development only. Renders nothing and attaches no listeners in production.
 */
export default function WebVitalsDev() {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return <WebVitalsReporter />;
}
