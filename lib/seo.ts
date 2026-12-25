import type { Metadata } from "next";
import { siteData } from "@/data/site";
import { getSiteUrl } from "@/lib/siteUrl";

const siteUrl = getSiteUrl();
const showLocationInMeta =
  (siteData as { showLocationInMeta?: boolean }).showLocationInMeta === true;
const siteTitle = showLocationInMeta
  ? "Mohit Fegade - Full-Stack Developer, Pune"
  : "Mohit Fegade - Full-Stack Developer";
const siteDescription = showLocationInMeta
  ? "Second-year B.Tech CSE student and full-stack developer in Pune building web apps."
  : "Full-stack developer pursuing B.Tech CSE and open to internships. Projects, activity and ways to get in touch.";

export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: `%s | ${siteData.fullName}`,
  },
  description: siteDescription,
  alternates: {
    canonical: "/",
  },
  keywords: [
    siteData.fullName,
    siteData.role,
    ...(showLocationInMeta ? [siteData.location] : []),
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
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "/",
    siteName: siteData.fullName,
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
    : undefined,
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
