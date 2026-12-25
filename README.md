# Mohit Fegade | Portfolio

Full-stack developer and B.Tech CSE student based in Pune, India. An editorial, motion-driven personal portfolio built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, GSAP, and Framer Motion.

**Live site:** `mohit-fegade-portfolio.vercel.app` · **Open to internships**

## Install & Local Development

Requires Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For a production build locally:

```bash
npm run build
npm run start
```

## Environment Variables

Copy [`.env.example`](.env.example) to `.env.local` and fill in only the integrations you need. Server-only secrets must never be prefixed with `NEXT_PUBLIC_`.

| Variable | Scope | Default / Format | Purpose |
| --- | --- | --- | --- |
| `GITHUB_TOKEN` | Server | Empty (uses snapshot fallback) | Read-only GitHub PAT for GraphQL pinned repos & activity |
| `NEXT_PUBLIC_SITE_URL` | Public | Empty (falls back to `https://mohit.dev`) | Canonical URL used for SEO metadata, sitemap, and Open Graph |
| `YOUTUBE_API_KEY` | Server | `PASTE_YOUR_KEY_HERE` | YouTube Data API v3 key for Activity section and daily snapshot workflow |
| `UPSTASH_REDIS_REST_URL` | Server | Empty | Upstash Redis REST URL for Legacy Passport Book likes & view stats |
| `UPSTASH_REDIS_REST_TOKEN` | Server | Empty | Upstash Redis REST token paired with `UPSTASH_REDIS_REST_URL` |
| `STORY_SALT` | Server | Empty (32+ random chars) | Secret salt for hashing visitor IPs in rate limiting |
| `GMAIL_USER` | Server | `mohitfegadeofficial@gmail.com` | Gmail sender address for `/api/contact` (Option 1) |
| `GMAIL_APP_PASSWORD` | Server | Empty | 16-char Google App Password for `/api/contact` (Option 1) |
| `RESEND_API_KEY` | Server | Empty | Resend API key for `/api/contact` (Option 2) |

## Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `next dev` | Start Next.js development server |
| `build` | `next build` | Create production build |
| `start` | `next start` | Serve production build locally |
| `lint` | `eslint .` | Run ESLint across the repository |
| `portrait:dissolve` | `node scripts/dissolve-portrait.mjs` | Generate portrait dissolve data/asset |
| `logos:fetch` | `node scripts/fetch-skill-logos.mjs` | Fetch skill logos into generated data/assets |
| `perf:turn` | `node scripts/perf-turn.mjs` | Measure passport book page-turn performance |
| `capture:projects` | `node scripts/capture-project-screenshots.mjs` | Capture screenshots for project case studies |
| `prepare:covers` | `node scripts/prepare-project-covers.mjs` | Prepare project cover images |
| `measure:ring` | `node scripts/measure-projects-ring.mjs` | Measure projects ring layout/performance |
| `audit:site` | `node scripts/audit-site.mjs` | Run automated site quality audit |
| `bake:posters` | `node scripts/bake-posters.mjs` | Bake static poster assets |
| `test:e2e` | `playwright test` | Run Playwright end-to-end tests |
| `check:content` | `node scripts/check-content.mjs` | Check content for placeholders/draft markers |
| `check:links` | `node scripts/check-links.mjs` | Verify internal/external links |
| `scan:secrets` | `node scripts/scan-secrets.mjs` | Scan repository for leaked secrets |

## Where to Edit Data Files

Most portfolio content, copy, and synced snapshots live in `data/`:

| File | Contents |
| --- | --- |
| `data/site.ts` | Site name, hero headline, portrait config, social links, availability |
| `data/navLinks.ts` | Top navigation links and section anchors |
| `data/projects.ts` | Featured projects, slugs, stacks, screenshots, and links |
| `data/skills.ts` | Skills list, categories, and tile metadata |
| `data/skillLogoMap.ts` | Skill name to logo asset mappings |
| `data/skillLogos.generated.json` | Generated skill logo manifest (`npm run logos:fetch`) |
| `data/journey.ts` | Scroll-driven Journey chapters |
| `data/story.ts` | Legacy Passport Book story copy and profile URLs |
| `data/consumption.ts` | Media/reading/consumption entries for the story book |
| `data/roadmap.ts` | Roadmap entries for the story book |
| `data/stats.ts` | Shared stats configuration |
| `data/github.ts` / `data/github-snapshot.json` | GitHub config and offline snapshot fallback |
| `data/leetcode.ts` / `data/leetcode-snapshot.json` | LeetCode manual stats and snapshot fallback |
| `data/youtube-snapshot.json` | YouTube snapshot fallback |
| `data/burstPacks.ts` / `data/burstWords.ts` | Skill tile click-burst packs and words |
| `data/portraitDissolve.json` / `data/portraitEdges.json` | Generated portrait shader/edge geometry |

## Architecture Map

```text
app/                Next.js App Router pages, metadata routes, and API handlers
  api/contact/      Contact form email delivery route
  api/stamps/       Passport book stamp/likes persistence route
  projects/[slug]/  Dynamic project detail pages
  privacy/          Privacy page
  dev/              Internal visual/motion preview labs (not for end users)
  icon.tsx, apple-icon.tsx, opengraph-image.tsx, robots.ts, sitemap.ts
components/         UI sections & interactive scenes (hero, projects, skills,
                    journey, activity, book/story, analytics, preloader, footer)
hooks/              Client hooks (physics, magnetic button, zero-gravity, scroll)
lib/                Pure helpers, API fetchers, motion configs, SEO/JSON-LD, sound
data/               Editable content configs and synced JSON snapshots
config/next/        Modular Next.js headers and image configuration
styles/             Shared stylesheet modules
types/              TypeScript domain types (journey, skills, work)
scripts/            Asset generation, snapshot updaters, perf & hygiene checks
tests/              Node and Playwright E2E tests
docs/               Feature docs and quality audit reports (docs/audit/)
```

## Deploy Notes

- **Hosting:** Deployed on **Vercel** (`next build` / zero-config App Router).
- **Required production env vars:** Set `NEXT_PUBLIC_SITE_URL` to the production domain so canonical URLs, `sitemap.xml`, `robots.txt`, and Open Graph metadata point to the right origin. Add `GITHUB_TOKEN`, `YOUTUBE_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `STORY_SALT`, and either Gmail (`GMAIL_USER` + `GMAIL_APP_PASSWORD`) or `RESEND_API_KEY` as needed.
- **Snapshots & revalidation:** GitHub, LeetCode, and YouTube integrations fall back to `data/*-snapshot.json` if API credentials are unset or rate-limited; update workflows live in `.github/workflows/`.
- **Security & headers:** HTTP security headers and image settings are organized in `config/next/` (`headers.js`, `images.js`) and wired via `next.config.ts`.
- **Pre-deploy checks:** Run `npm run lint`, `npx tsc --noEmit`, `npm run check:content`, `npm run scan:secrets`, and `npm run test:e2e`.

## Contact

- **Email:** mohitfegadeofficial@gmail.com

---

Designed and built by Mohit Fegade.
