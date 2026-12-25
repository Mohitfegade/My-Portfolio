# Round 2 Patch — C2+C4: Site URL Guard & Location-Off Meta

## Scope & Owned Files

- `lib/siteUrl.ts` (new)
- `scripts/check-env.mjs` (new)
- `lib/seo.ts` (updated)
- `lib/seo/jsonLd.ts` (updated)
- `app/opengraph-image.tsx` (updated)
- `app/sitemap.ts` (updated)
- `app/robots.ts` (updated)
- `docs/audit/needs.md` (appended `check:env` script entry)

## C2 — Site URL Guard (Zero `mohit.dev` Fallbacks)

1. **`lib/siteUrl.ts`**
   - `resolveSiteUrl()` checks in order:
     1. `process.env.NEXT_PUBLIC_SITE_URL` (trimmed, trailing slash stripped)
     2. `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` (normalized if scheme missing, trailing slash stripped)
     3. `"http://localhost:3000"` when `process.env.NODE_ENV !== "production"`
     4. `""` in production when neither env var is set
   - `getSiteUrl()` returns `resolveSiteUrl() || "http://localhost:3000"` so local production builds can still run while strict enforcement lives in `scripts/check-env.mjs`.
   - Zero fallbacks to `https://mohit.dev`.
2. **`scripts/check-env.mjs`**
   - Exits `1` with an actionable error message when:
     - `NODE_ENV === "production"` or `--strict` is passed and neither `NEXT_PUBLIC_SITE_URL` nor `VERCEL_PROJECT_PRODUCTION_URL` is set; or
     - The resolved URL equals `https://mohit.dev` (case-insensitive, ignoring trailing slash).
   - Requested in `docs/audit/needs.md`: `- script: check:env = node scripts/check-env.mjs`.
3. **Consumer Migration**
   - `lib/seo.ts`, `lib/seo/jsonLd.ts`, `app/sitemap.ts`, and `app/robots.ts` now import `getSiteUrl` from `@/lib/siteUrl`.
   - Removed `DEFAULT_SITE_URL` and `getSiteUrl()` from `lib/seo/jsonLd.ts`.
   - Verified zero remaining `mohit.dev` matches across `app/`, `lib/`, `data/`, `components/`, and `config/`.

## C4 — Location Off by Default in Meta, OG & JSON-LD

Controlled by `siteData.showLocationInMeta` (defaults to `false` when unset; read safely without editing `data/site.ts`).

| Surface | `showLocationInMeta = false` (default) | `showLocationInMeta = true` |
| --- | --- | --- |
| Default `<title>` (`lib/seo.ts`) | `Mohit Fegade - Full-Stack Developer` | `Mohit Fegade - Full-Stack Developer, Pune` |
| Default description (`lib/seo.ts`) | `Full-stack developer pursuing B.Tech CSE and open to internships. Projects, activity and ways to get in touch.` | `Second-year B.Tech CSE student and full-stack developer in Pune building web apps.` |
| `keywords` (`lib/seo.ts`) | Omits `siteData.location` | Includes `siteData.location` |
| OG image & `alt` (`app/opengraph-image.tsx`) | `Full-Stack Developer · Open to internships` | `Full-Stack Developer · Pune` |
| `Person` JSON-LD (`lib/seo/jsonLd.ts`) | `jobTitle: "Full-Stack Developer"`, no `address` / `homeLocation`, internship-open description | Includes `homeLocation` (`siteData.location`) and Pune description |
| `Person.sameAs` (`lib/seo/jsonLd.ts`) | All unique, non-TODO `http(s)://` URLs from `siteData.socials` | Same |
| `WebSite` JSON-LD description (`lib/seo/jsonLd.ts`) | Omits city; internship-open description | Includes Pune |

## Verification

### `scripts/check-env.mjs`

| Case | Result | Exit Code |
| --- | --- | --- |
| Default (dev, no env vars) | `check-env: OK (development default -> http://localhost:3000)` | `0` |
| `--strict` (no env vars) | Error: missing production site URL configuration | `1` |
| `--strict` with `NEXT_PUBLIC_SITE_URL=https://MOHIT.DEV/` | Error: invalid placeholder site URL detected | `1` |
| `--strict` with `VERCEL_PROJECT_PRODUCTION_URL=my-portfolio.vercel.app` | `check-env: OK (VERCEL_PROJECT_PRODUCTION_URL -> https://my-portfolio.vercel.app)` | `0` |

### `mohit.dev` Search

- `Get-ChildItem -Path "app","lib","data","components","config" -Recurse -File | Select-String -Pattern "mohit\.dev"` returned **0 matches**.

### Note on `sameAs`

- `lib/seo/jsonLd.ts` now reads `sameAs` strictly from `data/site.ts` (`siteData.socials`), filtering for unique non-TODO `http(s)://` URLs. Note that `data/site.ts` currently lists `linkedin: "https://linkedin.com/in/mohit"`, while `data/story.ts` has `about.linkedinUrl` (already flagged in `docs/audit/needs.md` for the data owner).
