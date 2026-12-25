# X8 Hygiene & Final `package.json` Scripts

Date: 2026-12-25  
Scope: `package.json` scripts (from `docs/audit/needs.md`), `npx knip` read-only audit, `npm run lint`, `npx tsc --noEmit`, `: any` / `as any` count, `README.md` refresh.

## 1. Scripts Applied to `package.json`

Added the 6 `- script:` entries from `docs/audit/needs.md` without modifying or removing any existing scripts or dependencies:

| Script | Command |
| --- | --- |
| `audit:site` | `node scripts/audit-site.mjs` |
| `bake:posters` | `node scripts/bake-posters.mjs` |
| `test:e2e` | `playwright test` |
| `check:content` | `node scripts/check-content.mjs` |
| `check:links` | `node scripts/check-links.mjs` |
| `scan:secrets` | `node scripts/scan-secrets.mjs` |

Total scripts in `package.json`: 16 (10 existing + 6 added).

## 2. Checks Summary

| Check | Command | Exit Code | Result |
| --- | --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | `2` | 2 errors (both in `app/layout.tsx`) |
| ESLint | `npm run lint` | `1` | 15 problems: 1 error, 14 warnings |
| Knip | `npx knip` | `1` | 23 unused files, 1 unused devDependency, 2 unlisted deps, 327 unused exports, 165 unused exported types, 154 duplicate exports |
| Explicit `any` | `: any` / `as any` across `app/`, `components/`, `lib/` | `0` | **0** matches |

## 3. TypeScript (`npx tsc --noEmit`, exit code `2`)

- `app/layout.tsx(3,10)`: `error TS2614: Module '"@/components/analytics/AnalyticsGate"' has no exported member 'AnalyticsGate'. Did you mean to use 'import AnalyticsGate from "@/components/analytics/AnalyticsGate"' instead?`
- `app/layout.tsx(4,10)`: `error TS2614: Module '"@/components/analytics/WebVitalsDev"' has no exported member 'WebVitalsDev'. Did you mean to use 'import WebVitalsDev from "@/components/analytics/WebVitalsDev"' instead?`

Logged in `docs/audit/needs.md` for the `app/layout.tsx` / X2 owner.

## 4. ESLint (`npm run lint`, exit code `1`)

15 problems (**1 error**, **14 warnings**):

### Errors (1)
- `components/ui/Deferred.tsx:69:7` — `react-hooks/set-state-in-effect`: calling `setMounted(true)` synchronously inside `useEffect` when `typeof IntersectionObserver === "undefined"`. Logged in `docs/audit/needs.md`.

### Warnings (14)
- `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` (4): `@typescript-eslint/no-unused-vars` at lines 1 (`crypto`), 214 (`serializedToolInput`), 225 (`toolInput`), 426 (`payload`).
- `app/dev/preloader-lab/PreloaderLabClient.tsx` (4): `@next/next/no-location-assign-relative-destination` at line 134; `@next/next/no-img-element` at lines 229, 246, 258.
- `components/preloader/Preloader.tsx` (1): `@next/next/no-img-element` at line 414.
- `components/story/ConsumptionClient.tsx` (4): `@next/next/no-img-element` at lines 634, 844, 1348, 1403.
- `scripts/measure-hero-tags.mjs` (1): `@typescript-eslint/no-unused-vars` at line 45 (`now`).

## 5. Knip Read-Only Report (`npx knip`, exit code `1`)

No files were deleted.

### Unused Files (23)
- `components/BuildingGlow.tsx`
- `components/CapsuleLabel.tsx`
- `components/CursorSpotlight.tsx`
- `components/GithubEmpty.tsx`
- `components/GithubProfile.tsx`
- `components/GithubSection.tsx`
- `components/GithubSkeleton.tsx`
- `components/GithubStats.tsx`
- `components/ui/Deferred.tsx` *(also causes the lone ESLint error)*
- `components/ui/SectionBoundary.tsx`
- `hooks/useCardSpotlight.ts`
- `lib/book/turnMath.test.mjs` *(test file)*
- `lib/layout/sectionSizes.ts`
- `lib/readiness.ts`
- `scripts/bake-foliage-shadows.mjs` *(manual asset script)*
- `scripts/bake-grain.mjs` *(manual asset script)*
- `scripts/bake-leather.mjs` *(manual asset script)*
- `scripts/check-journey-contrast.mjs` *(manual audit script)*
- `scripts/measure-hero-tags.mjs` *(manual perf script)*
- `scripts/optimize-preloader.mjs` *(manual asset script)*
- `scripts/sample-colors.mjs` *(manual utility script)*
- `scripts/test-physics.mjs` *(manual test script)*
- `tests/deferred.test.mjs` *(test file)*

### Unused devDependencies (1)
- `@lhci/cli` (`package.json:37:6`)

### Unlisted Dependencies (2)
- `server-only` (`lib/story/consumptionFeed.ts:1:8`)
- `chrome-launcher` (`scripts/audit-site.mjs:533:35`)

### Export Counts (summary)
- Unused exports: **327**
- Unused exported types: **165**
- Duplicate exports: **154**

Note: Many unused/duplicate exports reflect intentional dual named+default exports across `components/`, `data/`, `hooks/`, and `lib/`. A follow-up cleanup can add a `knip.json` config (ignoring manual `scripts/`, `*.test.mjs`, and `app/dev/`) before deciding on removals.

## 6. `: any` / `as any` Count

Command run across `app/`, `components/`, and `lib/` (`*.ts`, `*.tsx`) matching `:\s*any\b|\bas\s+any\b`:

- **Total matches:** `0`

## 7. `README.md` Updates

Rewrote `README.md` to include:
- Install & local development steps
- Environment variable table matching `.env.example` (9 variables)
- Full `package.json` scripts table (16 scripts)
- Editable data files table (`data/*`)
- Concise architecture map
- Vercel deploy & pre-deploy checklist notes

## 8. `docs/audit/needs.md` Entries Added

- `for X2 / app/layout.tsx owner`: fix named vs default imports for `AnalyticsGate` and `WebVitalsDev` (resolves `tsc --noEmit` exit code `2`).
- `for repo / X1 owner`: review unlisted deps (`server-only`, `chrome-launcher`) and unused devDependency (`@lhci/cli`).
- `for UI / components/ui/Deferred.tsx owner`: fix `react-hooks/set-state-in-effect` error at line 69 (resolves `npm run lint` exit code `1`).
