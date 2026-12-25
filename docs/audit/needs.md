# Quality Pass Cross-File Needs

## Scripts for package.json (X8 applies)

- script: audit:site = node scripts/audit-site.mjs
- script: bake:posters = node scripts/bake-posters.mjs
- script: test:e2e = playwright test
- script: check:content = node scripts/check-content.mjs
- script: check:links = node scripts/check-links.mjs
- script: scan:secrets = node scripts/scan-secrets.mjs
- script: audit:visual = node scripts/visual-stability.mjs
- script: check:env = node scripts/check-env.mjs

## Cross-File Requests

<!-- Append entries here as: `- for <owner>: <change>` -->
- for X6 (Security): `.github/workflows/ci.yml` invokes `node scripts/scan-secrets.mjs`; ensure it exists and exits non-zero only on real secret leaks.
- for content/story owner: `scripts/check-content.mjs` found `[DRAFT]` in `data/story.ts:61` (also leaked into `.next/server/app/index.rsc:123` and `index.segments/__PAGE__.segment.rsc:78`).
- for a11y/projects owner: axe reported 8 `serious` `color-contrast` violations on `/projects/precious` (0 on `/` and 404).
- for layout/analytics owner: baseline's 2× 404 console errors are `/_vercel/insights/script.js` and `/_vercel/speed-insights/script.js` (gate `@vercel/analytics` / `@vercel/speed-insights` behind `process.env.VERCEL` or handle local `next start` gracefully).
- for routing/legal owner: `GET /privacy` currently returns `404` (expected `200` by `tests/e2e/quality.spec.ts`).
- for X5: import `config/next/images.js` in `next.config.ts` and pass it to `images` (replaces inline `images` block).

- for X2: Update `app/layout.tsx` (or `lib/seo.ts` which it re-exports as `metadata`) so `metadataBase` uses `getSiteUrl()` from `@/lib/seo/jsonLd` (currently `process.env.NEXT_PUBLIC_SITE_URL ?? "https://mohit.dev"`), set `title: { default: "Mohit Fegade - Full-Stack Developer, Pune", template: "%s | Mohit Fegade" }`, `openGraph` (`type: "website"`, `locale: "en_IN"`, `url: "/"`, `siteName: "Mohit Fegade"`), `twitter: { card: "summary_large_image" }`, and `alternates: { canonical: "/" }`.
- for X2: Remove explicit `icons` (`/favicon.svg`), `openGraph.images` (`/og-image.svg`), and `twitter.images` (`/og-image.svg`) overrides from `lib/seo.ts` so Next.js file conventions (`app/icon.tsx`, `app/apple-icon.tsx`, `app/opengraph-image.tsx`) take effect automatically (in Next 16, explicit `images` in layout metadata overrides `opengraph-image.tsx`).
- for X2: Inject `buildPersonJsonLd()` and `buildWebSiteJsonLd()` from `@/lib/seo/jsonLd` (serialized via `serializeJsonLd`) as `<script type="application/ld+json">` inside `app/layout.tsx` `<head>` (or `app/page.tsx`).
- for X2 / data owner: Verify `data/site.ts` `socials.linkedin` (`https://linkedin.com/in/mohit`) vs `data/story.ts` `about.linkedinUrl` (`https://www.linkedin.com/in/mohitfegade777/`). `lib/seo/jsonLd.ts` uses the full `storyData.about.linkedinUrl` for `sameAs`. Also confirm production `NEXT_PUBLIC_SITE_URL` env var before launch (currently defaults to `https://mohit.dev`).
- for X2: In `app/layout.tsx`, remove direct `@vercel/analytics/next` (`<Analytics />`) and `@vercel/speed-insights/next` (`<SpeedInsights />`) imports/elements and render `<AnalyticsGate />` (`@/components/analytics/AnalyticsGate`) + `<WebVitalsDev />` (`@/components/analytics/WebVitalsDev`) inside `<body>`. Also consider optional `NEXT_PUBLIC_GSC_VERIFICATION` support in `lib/seo.ts` (`verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } : undefined`).
- for S2/home (`app/page.tsx` owner): Add `id="main-content"` (and optionally `tabIndex={-1}`) to `<main>` in `app/page.tsx` so the skip-to-content link added in `components/Navbar.tsx` lands cleanly on the main landmark.
- for repo owner (optional hardening): consider tightening `.gitignore` from `.env` / `.env*.local` to `.env*` + `!.env.example` so `.env.production` / `.env.development` cannot be committed accidentally.
- for API owner (optional hardening in `app/api/contact/route.ts`): remove env var names from the 503 error message and strip `\r`/`\n` from `params.name` in nodemailer `from`/`replyTo`.

- for S2 / Story: `components/story/AboutClient.tsx` (`PassportPortraitFrame`, line 93 `sizes="(max-width: 768px) 180px, 220px"`, `loading="eager"`) and `components/story/LinkedinClient.tsx` (line 156 `sizes="76px"`, `loading="eager"`) both render `/portrait.png` eagerly below the fold, matching the mobile unused preload sizes (`w=640` and `w=256` at 3x DPR). Change those below-the-fold book images to `loading="lazy"` (and audit whether any `<link rel="preload">` is generated for them via Next 16/React 19).
- for data / asset owner: `public/portrait-dissolved.png` does not exist in `public/` (only `portrait.png` and `portrait-fallback.svg` exist). `app/page.tsx` avoids a 404 via `fs.existsSync`, but `data/site.ts` (`siteData.portrait.dissolvedSrc`) and `Hero.tsx` default still point to `/portrait-dissolved.png` if rendered standalone without `portraitSrc`. Either commit `public/portrait-dissolved.png` or point `dissolvedSrc` to `/portrait.png`.
- for X2 / design owner: WCAG contrast audit of hero headline colors on `#FAF7F2` (`--bg`): `--ink` `#14110F` is **17.60:1** (AAA), while `--accent` `#FF6A13` is **2.68:1** (below WCAG AA 3.0:1 large-text / 4.5:1 normal-text thresholds). Left unchanged per no-redesign rule; consider a darker accent text variant if strict AA contrast is desired.
- for X2 / `app/layout.tsx` owner: `npx tsc --noEmit` fails (exit code 2) with 2 errors: `app/layout.tsx(3,10)` and `app/layout.tsx(4,10)` use named imports `{ AnalyticsGate }` and `{ WebVitalsDev }`, but both modules only export defaults (`import AnalyticsGate from "@/components/analytics/AnalyticsGate"` and `import WebVitalsDev from "@/components/analytics/WebVitalsDev"`).
- for repo / X1 owner: `npx knip` flags 2 unlisted dependencies (`server-only` imported at `lib/story/consumptionFeed.ts:1:8` and `chrome-launcher` imported at `scripts/audit-site.mjs:533:35`) and 1 unused devDependency (`@lhci/cli`).
- for UI / `components/ui/Deferred.tsx` owner: `npm run lint` fails (exit code 1) with 1 error at `components/ui/Deferred.tsx:69:7` (`react-hooks/set-state-in-effect`: `setMounted(true)` called synchronously inside `useEffect`).

## Round 2 — Boot Scheduler Wiring (R3)

- for Hero owner (`components/Hero.tsx`): enqueue `id: "hero-entrance"`, `priority: 10` via `enqueueBootTask` from `@/lib/boot/scheduler` and call `startBootScheduler()`.
- for Cursor owner (`components/CustomCursor.tsx`): enqueue `id: "custom-cursor"`, `priority: 20` for pointer listener/loop startup via `@/lib/boot/scheduler`.
- for Hero Shader owner (`components/hero/HeroShader.tsx`): enqueue `id: "hero-shader"`, `priority: 30` for WebGL compile/mount via `@/lib/boot/scheduler`.
- for Hero Tags owner (`components/hero/HeroTagsMount.tsx`): enqueue `id: "hero-tags"`, `priority: 40` for spawner/physics init via `@/lib/boot/scheduler`.
- for GSAP owner (`lib/gsap/`): enqueue `id: "gsap-scrolltrigger"`, `priority: 50` for `ScrollTrigger` registration/initial refresh via `@/lib/boot/scheduler`.
- for Activity owner (`components/ActivitySection.tsx`): enqueue `id: "activity-hydration"`, `priority: 60` for deferred activity tabs/rings hydration via `@/lib/boot/scheduler`.
- for Story owner (`components/story/StorySection.tsx`): enqueue `id: "story-textures-decode"`, `priority: 70` for offscreen book spread `decode()` via `@/lib/boot/scheduler`.
- for Projects owner (`components/projects/ProjectsSection.tsx` / `CylinderRing.tsx`): enqueue `id: "projects-ring"`, `priority: 80` for cylinder ring setup via `@/lib/boot/scheduler`.

## Round 3 — W5 JavaScript Diet Migrations

- for motion/hooks owner: Create a tiny shared `usePrefersReducedMotion()` hook (`matchMedia`, ~0.3 KB) and replace `useReducedMotion` from `framer-motion` in `app/dev/burst/page.tsx`, `components/activity/FlipStage.tsx`, `components/story/StoryViewer.tsx`, `components/ActivityRing.tsx`, `components/FooterBottom.tsx`, `components/FooterColumns.tsx`, `components/FooterWordmark.tsx`, and `components/GithubStats.tsx`.
- for Story owner (`components/story/StorySection.tsx`): Dynamically import `FlipBook` (`2llflw39ytnt9.js`, 18.3 KB gzip) and lazy-load `LightboxHost` + `StoryViewerHost` via `next/dynamic(..., { ssr: false })` on first open.
- for Projects owner (`components/projects/ProjectsClient.tsx`): Dynamically import `CylinderRing` with a fixed-height placeholder (and switch `CylinderRing.tsx`, `ProjectOverlay.tsx`, `useRingGestures.ts` from `@/lib/gsap/register` to `@/lib/gsap/core`).
- for Activity owner (`components/ActivitySection.tsx`): Dynamically import `FlipStage` inside the existing `<Suspense fallback={<ActivitySkeleton />}>` boundary.
- for motion owner: Migrate the 12 simple `framer-motion` files (`Lightbox`, `BurstLayer`, `ChapterText`, `ContactModal`, `FooterTop`, `HeroDecor`, `JourneyStatic`, `MobileMenu`, `PhotoCard`, `SkillTooltip`, `VacuumBubble`, `WordmarkLetter`) to CSS/GSAP where safe, and wrap remaining complex motion subtrees in `<LazyMotion features={domAnimation}>` (dynamic `domMax` only for `layoutId`/`layout`).
- for build/perf owner: After Round 3 merges, run `ANALYZE=true npm run build` to measure `.browserslistrc` impact on `0cz1d0mv5g_q7.js` (38.6 KB gzip) and total initial `/` JS vs the `477.7 KB` Round 2 R4 baseline.
