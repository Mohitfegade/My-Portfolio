import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AnalyticsGate from "@/components/analytics/AnalyticsGate";
import WebVitalsDev from "@/components/analytics/WebVitalsDev";
import { fontVariables } from "@/lib/fonts";
import { siteMetadata } from "@/lib/seo";
import {
  buildPersonJsonLd,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonLd";
import { buildPreloaderGateScript } from "@/lib/preloader/handoff";
import preloaderMeta from "@/public/preloader/meta.json";
import Preloader from "@/components/preloader/Preloader";
import "./globals.css";

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = {
  themeColor: "#FAF7F2",
  width: "device-width",
  initialScale: 1,
};

const personJsonLd = serializeJsonLd(buildPersonJsonLd());
const websiteJsonLd = serializeJsonLd(buildWebSiteJsonLd());

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={fontVariables}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add("js")`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: buildPreloaderGateScript(preloaderMeta.bg),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: personJsonLd }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
        />
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body
        suppressHydrationWarning
        className="bg-[var(--bg)] text-[var(--ink)] font-sans antialiased"
      >
        <Preloader />
        {children}
        <AnalyticsGate />
        <WebVitalsDev />
      </body>
    </html>
  );
}
