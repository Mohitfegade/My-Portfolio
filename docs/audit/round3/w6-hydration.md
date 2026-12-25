# Round 3 — W6: Selective Hydration & Suspense Boundaries (`app/page.tsx`)

- **Owner:** W6
- **Files edited:** `app/page.tsx`, `docs/audit/round3/w6-hydration.md`
- **Context:** Round 2 attribution (`docs/audit/round2/longtasks.md`) showed React 19 hydration/commit (`1xjxc2fgo7fd3.js`) stalling the main thread for **478–1,028 ms** on desktop and **800–2,638 ms** (LoAF blocking including `$RV` layout/paint flush) on mobile, with below-the-fold sections hydrating together instead of inside isolated boundaries.

## Changes Made in `app/page.tsx`

1. **Imported `SECTION_MIN_HEIGHTS`** from `@/lib/layout/sectionSizes` and added a lightweight `SectionFallback` helper (`<div aria-hidden="true" className="w-full" style={{ minHeight }} />`).
2. **Wrapped every below-the-fold heavy section in its own dedicated `<Suspense>` boundary** to enable React 19 selective hydration with reserved heights (preventing CLS):

| Section | `<Suspense fallback>` | `content-visibility: auto` | `containIntrinsicBlockSize` | Notes |
| --- | --- | --- | --- | --- |
| `Hero` | *(none — above the fold)* | **No** | — | Preserved eager LCP render |
| `StorySection` | `SectionFallback` (`SECTION_MIN_HEIGHTS.story`) | **Yes** | `SECTION_MIN_HEIGHTS.story` | Previously `fallback={null}`. `LightboxHost` and `StoryViewerHost` both use `createPortal(..., document.body)`, so CSS containment does not clip `fixed` overlays. |
| `SkillsSection` | `SectionFallback` (`SECTION_MIN_HEIGHTS.skills`) | **Yes** | `SECTION_MIN_HEIGHTS.skills` | Non-sticky below-the-fold section |
| `ProjectsSection` | `SectionFallback` (`SECTION_MIN_HEIGHTS.projects`) | **Yes** | `SECTION_MIN_HEIGHTS.projects` | Isolates Projects Ring hydration |
| `JourneyDivider` | *(unchanged)* | **No** | — | Tiny divider |
| `JourneySection` | `SectionFallback` (`SECTION_MIN_HEIGHTS.journey`) | **No** | — | Omitted `content-visibility: auto` for sticky-scroll / ScrollTrigger safety |
| `ActivitySection` | `ActivitySkeleton` inside `minHeight: SECTION_MIN_HEIGHTS.activity` | **Yes** | `SECTION_MIN_HEIGHTS.activity` | Preserves existing skeleton while guaranteeing reserved height |
| `Footer` | `SectionFallback` (`SECTION_MIN_HEIGHTS.footer`) | **Yes** | `SECTION_MIN_HEIGHTS.footer` | Isolates Footer Wordmark / Contact Form |

## Design & Compatibility Notes

- Used `containIntrinsicBlockSize` (rather than single-value `containIntrinsicSize`) so intrinsic height reservations do not interfere with inline sizing of `width: 100%` block sections.
- All existing features preserved: preloader, hero, magnetic Resume button, hero shader, projects ring, flip book + sound + stamps, activity tabs + skeleton, custom cursor, and hash links (`content-visibility: auto` automatically reveals subtrees targeted by fragment navigation).
- No changes made to `package.json`, `lib/layout/sectionSizes.ts`, or any other agent's files.

## Verification

- `npx tsc --noEmit` — **exit code 0** (no errors).
- `npx eslint app/page.tsx` — **exit code 0** (no errors/warnings).

## Open Decisions / Follow-ups

- Re-measure Round 3 Lighthouse/LoAF traces (desktop + mobile, first-visit / repeat-visit / `/?nopreload`) to confirm reduction in the `~6.2s` `1xjxc2fgo7fd3.js` commit wave and the `$RV` style/layout blocking frames.
- No entries appended to `docs/audit/needs.md`.
