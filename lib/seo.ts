import type { Metadata } from "next";
import { siteData } from "@/data/site";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mohit.dev";
const tagline = `${siteData.tagline.prefix}${siteData.tagline.accent}`;
const siteTitle = `${siteData.fullName} | Full-stack Developer`;
const siteDescription = `${tagline}. ${siteTitle} based in ${siteData.location}.`;

export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: `%s | ${siteData.fullName}`,
  },
  description: siteDescription,
  keywords: [
    siteData.fullName,
    siteData.role,
    siteData.location,
    "Next.js",
    "TypeScript",
    "System Architecture",
    "Product Engineering",
    ...siteData.badges,
    "Software Engineering Portfolio",
  ],
  authors: [
    {
      name: siteData.fullName,
      url: siteUrl,
    },
  ],
  creator: siteData.fullName,
  publisher: siteData.fullName,
  icons: {
    icon: [
      {
        url: "/favicon.svg",
        type: "image/svg+xml",
      },
    ],
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  openGraph: {
    title: siteTitle,
    description: `${tagline} — ${siteTitle} in ${siteData.location}.`,
    url: "/",
    siteName: `${siteData.fullName} Portfolio`,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: `${siteTitle} — ${tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: `${tagline} — ${siteTitle} in ${siteData.location}.`,
    images: ["/og-image.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};
