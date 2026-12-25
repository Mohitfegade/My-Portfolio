import { cleanSocialUrl } from "../lib/url/cleanSocial";
import { getEnabledNavLinks } from "./navLinks";

export interface NavLink {
  label: string;
  href: string;
}

export type SocialPlatform =
  | "github"
  | "linkedin"
  | "youtube"
  | "instagram"
  | "email";

export const socials: Record<SocialPlatform, string> = {
  github: cleanSocialUrl("https://github.com/Mohitfegade"),
  linkedin: cleanSocialUrl("https://www.linkedin.com/in/mohitfegade777/"),
  youtube: cleanSocialUrl("https://www.youtube.com/@mohitfegadeofficial"),
  instagram: cleanSocialUrl("https://www.instagram.com/mohitfegadeofficial/"),
  email: cleanSocialUrl("mailto:mohitfegadeofficial@gmail.com"),
};

export interface SocialLink {
  label: string;
  href: string;
  platform: SocialPlatform;
}

export interface Tagline {
  prefix: string;
  accent: string;
}

export interface ResumeInfo {
  path: string;
  caption: string;
  buttonLabel: string;
}

export interface PortraitAsset {
  src: string;
  dissolvedSrc: string;
  fallbackSrc: string;
  alt: string;
}

export interface SiteData {
  name: string;
  fullName: string;
  role: string;
  location: string;
  showLocationInMeta: boolean;
  tagline: Tagline;
  availability: string;
  socials: readonly SocialLink[];
  badges: readonly string[];
  resume: ResumeInfo;
  navLinks: NavLink[];
  portrait: PortraitAsset;
}

export const siteData: SiteData = {
  name: "MOHIT",
  fullName: "Mohit",
  role: "Full-stack developer",
  location: "IND",
  showLocationInMeta: false,
  tagline: {
    prefix: "Build Your ",
    accent: "Legacy",
  },
  availability: "Available for internships",
  socials: [
    {
      label: "GitHub",
      href: socials.github,
      platform: "github",
    },
    {
      label: "LinkedIn",
      href: socials.linkedin,
      platform: "linkedin",
    },
    {
      label: "YouTube",
      href: socials.youtube,
      platform: "youtube",
    },
    {
      label: "Instagram",
      href: socials.instagram,
      platform: "instagram",
    },
    {
      label: "Email",
      href: socials.email,
      platform: "email",
    },
  ],
  badges: [
    "Google Student Ambassador",
    "GDG",
    "Postman Student Expert",
  ],
  resume: {
    path: "/resume.pdf",
    caption: "VIEW PDF · 2 PAGES",
    buttonLabel: "Download CV",
  },
  navLinks: getEnabledNavLinks().map(({ label, href }) => ({ label, href })),
  portrait: {
    src: "/portrait.png",
    dissolvedSrc: "/portrait-dissolved.png",
    fallbackSrc: "/portrait-fallback.svg",
    alt: "Illustrated portrait of Mohit",
  },
};

export default siteData;
