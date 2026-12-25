# X4 — SEO, Social & Pages Audit

## Summary of Implemented Files

| File | Purpose | Notes |
| --- | --- | --- |
| `lib/seo/jsonLd.ts` | `buildPersonJsonLd()`, `buildWebSiteJsonLd()`, `getSiteUrl()`, `getVerifiedSameAs()`, `serializeJsonLd()` | Uses verified facts only. `sameAs` pulls only non-TODO `http(s)` URLs (GitHub, LinkedIn from `data/story.ts`, YouTube, Instagram). |
| `app/opengraph-image.tsx` | Dynamic 1200×630 PNG OG image (`next/og` `ImageResponse`) | Site palette (`#FAF7F2`, `#14110F`, `#FF6A13`); shows `"M."` monogram, `"Mohit Fegade"`, and `"Full-Stack Developer · Pune"`. |
| `app/icon.tsx` | 32×32 PNG favicon (`next/og` `ImageResponse`) | Crisp `"M."` monogram (`#14110F` bg, `#FAF7F2` M, `#FF6A13` dot). |
| `app/apple-icon.tsx` | 180×180 PNG Apple touch icon (`next/og` `ImageResponse`) | Crisp `"M."` monogram matching `app/icon.tsx`. |
| `app/sitemap.ts` | XML sitemap generator (`MetadataRoute.Sitemap`) | Includes `/`, `/privacy`, and every visible project `/projects/[slug]` from `getVisibleProjects()`. |
| `app/robots.ts` | Robots directives (`MetadataRoute.Robots`) | `allow: "/"`, `disallow: ["/dev/", "/api/"]`, points to `${siteUrl}/sitemap.xml`. |
| `app/not-found.tsx` | Branded 404 page | Matches site palette with `"M."` monogram and clear links to `/` and `/#projects`. |
| `app/privacy/page.tsx` | Honest, concise privacy notice | Explains anonymous functional cookie (`lp_vid`) + local storage for Passport stamps, cookieless aggregated analytics (Vercel Analytics & Speed Insights), contact inquiry handling, and contact email. |

## Items Flagged for User Review

1. **Privacy page review (`app/privacy/page.tsx`)**: Review copy before launch, especially the retention window (`lp_vid` cookie: up to 1 year) and how contact form submissions are retained/deleted in `app/api/contact/route.ts`.
2. **Production domain (`NEXT_PUBLIC_SITE_URL`)**: Both `lib/seo.ts` and `lib/seo/jsonLd.ts` default to `https://mohit.dev` when `NEXT_PUBLIC_SITE_URL` is unset. Confirm the real production domain and set `NEXT_PUBLIC_SITE_URL` in deployment env vars.
3. **LinkedIn URL mismatch**: `data/site.ts` lists `https://linkedin.com/in/mohit`, while `data/story.ts` lists `https://www.linkedin.com/in/mohitfegade777/`. `lib/seo/jsonLd.ts` uses `storyData.about.linkedinUrl` for `sameAs`.
4. **Visible projects in sitemap**: Currently includes `precious`, `gst-saathi`, and `snake-game` (all 3 from `getVisibleProjects()`).

## Cross-File Needs Added to `docs/audit/needs.md`

- **For X2**: Update `app/layout.tsx` / `lib/seo.ts` metadata (`metadataBase`, `title.default: "Mohit Fegade - Full-Stack Developer, Pune"`, `title.template: "%s | Mohit Fegade"`, `openGraph`, `twitter: { card: "summary_large_image" }`, `alternates: { canonical: "/" }`).
- **For X2**: Remove explicit `icons`, `openGraph.images`, and `twitter.images` overrides in `lib/seo.ts` so `app/icon.tsx`, `app/apple-icon.tsx`, and `app/opengraph-image.tsx` are used automatically by Next.js 16.
- **For X2**: Inject `buildPersonJsonLd()` and `buildWebSiteJsonLd()` via `<script type="application/ld+json">` using `serializeJsonLd()`.
- **For X2 / data owner**: Reconcile `data/site.ts` `socials.linkedin` with `data/story.ts` `about.linkedinUrl`, and confirm `NEXT_PUBLIC_SITE_URL`.

## Verification

- TypeScript check (`npx tsc --noEmit`): passed (exit code 0, 25s, no errors).
