# My Journey Section (`#journey`)

The scroll-driven `"My Journey"` section lives directly after `#projects` and before `#footer` in `app/page.tsx` (`<JourneySection />` preceded by `<JourneyDivider />`).

---

## Architecture

| File | Responsibility |
| --- | --- |
| `types/journey.ts` | `Chapter`, `ChapterPhoto`, `ChapterColorToken`, and `StickerName` TypeScript interfaces |
| `lib/journeyConfig.ts` | Chapter cycle (`CHAPTER_COLORS`), bottom-sheet bar & end-capsule geometry (`BAR_SIDE_INSET_VW`, `BAR_RADIUS`, `CAPSULE_W`, `CAPSULE_H`, `PANEL_INSET`, `PANEL_TOP`, `PANEL_RADIUS`), `PHASE` thresholds (`0.12` / `0.88`), `SPRING` physics, and `TODO` gating (`getVisibleJourneyChapters`, `shouldRenderJourneySection`) |
| `data/journey.ts` | Single source of truth for the 5 chapters (`origin`, `learning`, `communities`, `building`, `now`) |
| `hooks/useJourneyMode.ts` | Switches between `"scroll"` (desktop/tablet `>= 768px` with motion enabled) and `"static"` (`< 768px` mobile or `prefers-reduced-motion: reduce`) |
| `hooks/useJourneyProgress.ts` | Drives clip-path morph, spring-eased horizontal `trackX`, interpolated chapter background color, capsule/content crossfade opacity, active chapter index, and dot smooth scroll |
| `components/JourneySection.tsx` | Section shell sizing (`100svh * (N + 1.2)`), `#journey-open-target` anchor at `p = 0.10`, and production `< 2` chapters guard |
| `components/JourneyStage.tsx` | Sticky `100svh` viewport stage (`JourneyPanel`, `JourneyTrack`, `ChapterDots`) |
| `components/JourneyPanel.tsx` & `CapsuleLabel.tsx` | Animated `clip-path` panel + crisp `1.5px` `#14110F` border + 4% dot-grid texture + left `"MY JOURNEY"` capsule badge |
| `components/JourneyTrack.tsx` & `ChapterSlide.tsx` | Horizontal slide row with layered parallax (`BigNumeral` `0.6x`, text `1x`, photos `1.12x`, stickers `1.25x`) and off-screen visibility culling |
| `components/ChapterText.tsx` & `BigNumeral.tsx` | Monospace chapter pill, non-uppercase Anton title with Space Grotesk italic `accentWord`, `46ch` story, chips, staggered `70ms` reveals, and stroked `70svh` numeral |
| `components/ChapterDots.tsx` | Floating bottom-center chapter navigation dots + progress bar |
| `components/PhotoCard.tsx`, `Sticker.tsx`, `StickerLayer.tsx` | Taped cream snapshots and original die-cut white-outlined flat SVG stickers with shared-rAF cursor tilt |
| `components/JourneyStatic.tsx` | Vertical stacked chapter card list for mobile (`< 768px`) and `prefers-reduced-motion` |

---

## 1. Fill or Update Chapters (`data/journey.ts`)

1. Open `data/journey.ts` and fill in chapters (for example `01` `origin` and `02` `learning` when ready — only use **real stories and real photos**).
2. Add chapter photos under `public/journey/chapter-NN/` (recommended **1600px** long edge, `.webp` or `.jpg` **under 250 KB**; see `public/journey/README.md`) and reference `/journey/chapter-NN/photo.webp` in `chapter.photos`.
3. Set `accentWord` to a single word inside `chapter.title` to render it in **Space Grotesk italic**.

---

## 2. How `TODO` Filtering Works (`lib/todo.ts`, `lib/journeyConfig.ts`)

- In **development** (`npm run dev`), chapters with `title: "TODO"` or `story: "TODO"` remain visible with dashed `TODO` outlines and photo placeholders so layout can be previewed.
- In **production** (`next build` / `next start`), any chapter whose `story` is `"TODO"` is skipped (`getVisibleJourneyChapters`). If fewer than **2** non-TODO chapters remain (`MIN_PRODUCTION_CHAPTERS = 2`), both `<JourneySection />` and the `"Journey"` link in `data/navLinks.ts` automatically omit themselves.

---

## 3. Add or Remove a Chapter & Choose Colors

- Add or remove a `Chapter` object in `journeyChapters` inside `data/journey.ts`. Section scroll height (`100svh * (N + 1.2)`), chapter dots, color interpolation stops, and `"Chapter XX of YY"` labels adapt automatically.
- Cycle chapter colors automatically via `CHAPTER_COLORS` in `lib/journeyConfig.ts`: `#19b573` (green), `#dc4e2f` (red), `#2b54eb` (blue), `#ebc747` (yellow), repeating (`CHAPTER_COLORS[index % 4]`).
- `getChapterTheme()` in `lib/colorUtils.ts` selects ink (`#14110F`) or cream (`#FFFDF8`) foreground text color plus WCAG AA verified muted text, chip, tape, dot, and sticker contrast accents automatically. Run `node scripts/check-journey-contrast.mjs` to verify contrast ratios.

---

## 4. Tune Scroll Phases & Spring Feel (`lib/journeyConfig.ts`)

```ts
export const PHASE = {
  emerge: 0.12, // p = 0..0.12: wide 90% rounded sheet rises from bottom into full panel
  shrink: 0.88, // p = 0.88..1.0: panel shrinks into borderless left capsule
} as const;

export const SPRING = {
  stiffness: 120,
  damping: 30,
  mass: 0.4,
} as const;
```

Adjust `PHASE` fractions to allocate more/less scroll distance to the capsule transitions, or tune `SPRING` for tighter/softer horizontal slide smoothing.
