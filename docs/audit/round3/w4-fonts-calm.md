# W4 — Fonts Without Swaps (Round 3)

## Problem (from `docs/audit/round3/before.md`)
- Font swaps after FCP remained **27/27 unchanged** across all 6 scenarios (5/2/2/6/6/6).
- Desktop `loadingdone`: `4982.6–5135.4ms` (R2) → `4589.7–4963.4ms` (R3); mobile: `6613.5–7409.6ms` (R2) → `4794.7–5889.4ms` (R3).
- Root cause: `app/layout.tsx` attached `fontVariables` from `lib/fonts.ts` to `<html>`, which included `--font-instrument-serif`, `--font-caveat`, and `--font-dotgothic16` globally even though those 3 faces are only used inside the Passport Book (`StorySection`).

## Changes
1. **`lib/fonts.ts`**
   - Kept all 6 individual named font exports intact (`anton`, `spaceGrotesk`, `jetbrainsMono`, `instrumentSerif`, `caveat`, `dotGothic`).
   - Narrowed `fontVariables` to ONLY the 3 above-the-fold fonts: `anton.variable`, `spaceGrotesk.variable`, `jetbrainsMono.variable`.
   - Exported `storyFontVariables` containing `instrumentSerif.variable`, `caveat.variable`, `dotGothic.variable`.
2. **`components/story/StoryFonts.tsx`** (new)
   - Wrapper component rendering `<div className={`${storyFontVariables} contents`}>{children}</div>` so CSS custom properties inherit to the book without altering box layout.
3. **`components/story/StorySection.tsx`**
   - Wrapped `<FlipBook />`, `<LightboxHost />`, and `<StoryViewerHost />` inside `<StoryFonts>`.

## Verification: Zero Above-the-Fold Usage
Recursive search across `app/`, `components/`, and `lib/` for `instrument-serif`, `instrumentSerif`, `Instrument Serif`, `font-serif`, `caveat`, `Caveat`, `font-hand`, `dotgothic`, `dotGothic`, `DotGothic`, `font-dot`, and `font-handwriting`:

- **Above-the-fold / global (`app/layout.tsx`, hero, nav, preloader, projects, activity):** **0 references**.
- **CSS token definitions (`app/globals.css:23-25`):** maps `--font-serif`, `--font-hand`, and `--font-dot` to the CSS variables with fallbacks (`Georgia, serif`, `cursive`, `var(--font-jetbrains-mono), monospace`).
- **Inside `<StoryFonts>` (`StorySection`):**
  - `components/book/art/DotText.tsx` (`font-dot`)
  - `components/book/art/NameTag.tsx` (`--font-caveat`)
  - `components/book/art/Postcard.tsx` (`--font-caveat`)
  - `components/story/AboutClient.tsx` (`font-hand`)
  - `components/story/AboutSpread.tsx` (`font-hand`)
  - `components/story/ConsumptionClient.tsx` (`font-serif`, `font-handwriting`)
  - `components/story/HelloSpread.tsx` (`font-serif`)
  - `components/story/InstagramSpread.tsx` (`font-serif`)
  - `components/story/LinkedinClient.tsx` (`font-serif`)
  - `components/story/RoadmapSpread.tsx` (`font-serif`)
  - `components/story/ThankYouSpread.tsx` (`font-serif`, `font-handwriting`)
  - `components/story/YoutubeClient.tsx` (`font-serif`)
- **Dev-only route outside `<StoryFonts>`:**
  - `app/dev/flip-lab/FlipLabClient.tsx` (lines 79, 99, 121, 147) uses `font-serif`. Not owned by W4; falls back to `Georgia, serif` unless wrapped with `storyFontVariables` if desired.

## Follow-up Note
- Note: `app/layout.tsx` still imports `fontVariables` from `@/lib/fonts` (no edit required there since `fontVariables` now contains only the 3 above-the-fold fonts).
- Note: `<StoryFonts>` scopes the CSS variables to `#story`; any font downloads for `Instrument Serif`, `Caveat`, and `DotGothic16` now depend on elements inside `<StorySection>` rather than `<html>`.
