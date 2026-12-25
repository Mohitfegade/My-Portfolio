import { siteData } from "@/data/site";
import { getSiteUrl } from "@/lib/siteUrl";
import { isTodo } from "@/lib/todo";

const showLocationInMeta =
  (siteData as { showLocationInMeta?: boolean }).showLocationInMeta === true;

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || isTodo(trimmed)) return false;
  return /^https?:\/\//i.test(trimmed);
}

/** Collects unique, non-TODO external profile URLs from `data/site.ts` for JSON-LD `sameAs`. */
export function getVerifiedSameAs(): string[] {
  const unique = new Set<string>();
  for (const social of siteData.socials) {
    if (isValidHttpUrl(social.href)) {
      unique.add(social.href.trim());
    }
  }
  return Array.from(unique);
}

/** Builds a schema.org `Person` JSON-LD object using verified facts only. */
export function buildPersonJsonLd() {
  const siteUrl = getSiteUrl();
  const sameAs = getVerifiedSameAs();

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Mohit Fegade",
    url: siteUrl,
    jobTitle: "Full-Stack Developer",
    description: showLocationInMeta
      ? "Second-year B.Tech CSE student and full-stack developer in Pune building web apps."
      : "Full-stack developer pursuing B.Tech CSE and open to internships. Projects, activity and ways to get in touch.",
    ...(showLocationInMeta
      ? {
          homeLocation: {
            "@type": "Place",
            name: siteData.location,
          },
        }
      : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/** Builds a schema.org `WebSite` JSON-LD object for the portfolio root. */
export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Mohit Fegade",
    url: siteUrl,
    description: showLocationInMeta
      ? "Portfolio of Mohit Fegade, a second-year B.Tech CSE student and full-stack developer in Pune building web apps."
      : "Portfolio of Mohit Fegade — full-stack developer pursuing B.Tech CSE and open to internships. Projects, activity and ways to get in touch.",
    inLanguage: "en-IN",
    author: {
      "@type": "Person",
      name: "Mohit Fegade",
      url: siteUrl,
    },
  };
}

/** Escapes `<` characters so serialized JSON-LD is safe inside `<script>` tags. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
