# X3 — Readiness & Placeholders Audit

## Files Created

| File | Purpose |
| --- | --- |
| `lib/readiness.ts` | SSR-safe readiness registry (`markReady`, `whenReady`, `isReady`) with dev-only `window.__ready` mirror and non-hanging timeout fallback |
| `lib/layout/sectionSizes.ts` | `SECTION_MIN_HEIGHTS` CSS `clamp()` height expressions for `hero`, `story`, `skills`, `projects`, `journey`, `activity`, `footer` |
| `components/ui/Deferred.tsx` | Client wrapper using `IntersectionObserver` (`rootMargin="600px"`), `useDeferredReady()` hook, cross-fade placeholder, `timeoutMs=4000` fallback, preserved `minHeight` |
| `components/ui/SectionBoundary.tsx` | React class `ErrorBoundary` with quiet same-size fallback (`minHeight`) and Retry button |
| `scripts/bake-posters.mjs` | Playwright + `sharp` script baking closed book and projects ring posters as `<= 40 KB` WebP files in `public/posters/` |
| `tests/deferred.test.mjs` | Node test suite covering `markReady`, `isReady`, `whenReady`, and timeout fallback |

## Measured Section Heights (Playwright, `http://localhost:3000`)

| Viewport | `hero` | `story` | `skills` | `projects` | `journey` | `activity` | `footer` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `360x740` | 740 | 740 | 835 | 305 | 3941 | 1422 | 7\* |
| `390x844` | 844 | 844 | 893 | 317 | 3812 | 1436 | 7\* |
| `768x1024` | 1024 | 1024 | 775 | 661 | 5099 | 988 | 0\* |
| `1280x720` | 720 | 720 | 773 | 807 | 3597 | 787 | 0\* |
| `1440x900` | 900 | 900 | 874 | 869 | 4486 | 787 | 0\* |
| `1920x1080` | 1080 | 1080 | 876 | 1019 | 5375 | 787 | 0\* |
| `2560x1440` | 1440 | 1440 | 876 | 1219 | 7154 | 787 | 0\* |

\* `footer` was dynamically imported and not scrolled into view during the height sweep, so `SECTION_MIN_HEIGHTS.footer` uses a conservative responsive estimate (`clamp(520px, calc(960px - 30vw), 820px)`).

## Baked Posters (`public/posters/`)

| File | Bytes | Size | Dimensions / Quality | Status |
| --- | ---: | ---: | --- | --- |
| `book-poster-desktop.webp` | 37,774 | 36.9 KB | `1440w`, `q=70` | Baked (`<= 40 KB`) |
| `book-poster-mobile.webp` | 20,808 | 20.3 KB | `390w`, `q=78` | Baked (`<= 40 KB`) |
| `projects-poster-desktop.webp` | 24,008 | 23.4 KB | `1440w`, `q=78` | Baked (`<= 40 KB`) |
| `projects-poster-mobile.webp` | — | — | Pending | Selector updated to `#projects`; server stopped (`3000`/`3001`/`3005` down) before final re-run |

## Verification

- `node --test tests/deferred.test.mjs`: **4 passed, 0 failed** (433 ms)
- `npx tsc --noEmit` (filtered to X3 files): **0 errors**
- `docs/audit/needs.md`: appended `- script: bake:posters = node scripts/bake-posters.mjs`

## Open Item

- Re-run `node scripts/bake-posters.mjs` once a dev/start server is running on `http://localhost:3000` (or set `BASE_URL`) to generate `public/posters/projects-poster-mobile.webp`.
