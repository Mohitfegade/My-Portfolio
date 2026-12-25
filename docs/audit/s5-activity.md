# S5 — Activity Section Audit

**Scope:** `components/ActivitySection.tsx`, `components/ActivityRing.tsx`, `components/ActivitySkeleton.tsx`, `components/activity/FlipStage.tsx`, `components/activity/PanelFrame.tsx`, `components/activity/flip/{CoinFlip,RiseBars,RollNumber,SwapText}.tsx` (read-only inspection of `components/TabSwitcher.tsx`, `lib/activity/flipTimeline.ts`, `lib/todo.ts`, `data/stats.ts`, and `lib/{github,leetcode,youtube}/build*Model.ts`).

## Checklist Verification

### 1. Fixed Card Height Token (`CLS = 0` across tabs) — **PASS**
- `lib/activity/flipTimeline.ts` defines `CARD_HEIGHT_DESKTOP_PX = 540` and `CARD_HEIGHT_TABLET_PX = 760`.
- `components/ActivitySkeleton.tsx` (`md:h-[760px] lg:h-[540px]`), `components/activity/FlipStage.tsx` (`md:h-[760px] lg:h-[540px]`), and `components/activity/PanelFrame.tsx` (`md:h-[760px] lg:h-[540px]`) all match those exact height tokens so Suspense resolution and GitHub/LeetCode/YouTube tab switches do not shift layout on tablet or desktop.
- Below `768px`, `FlipStage.tsx` locks `mobileHeight` to the measured card height during flips and transitions height over `MOBILE_HEIGHT_DURATION_MS` (`600ms`) with `FLIP_EASING` (disabled when `prefers-reduced-motion` is active).

### 2. External Links & Avatar Images — **PASS**
- `components/activity/PanelFrame.tsx` renders the profile anchor with `target="_blank"` and `rel="noopener noreferrer"` (and sets `tabIndex={-1}` while flipping).
- No other `<a>`, `<img>`, or `<Image>` tags exist inside `components/activity/**`, `components/ActivitySection.tsx`, `components/ActivityRing.tsx`, `components/TabSwitcher.tsx`, or `lib/{github,leetcode,youtube}/build*Model.ts`.
- `PanelAvatar` uses `next/image` with fixed dimensions (`width={128}`, `height={128}`, `h-28 w-28 md:h-[128px] md:w-[128px]`), `alt={avatar.alt}`, `loading="lazy"`, `unoptimized`, and an `onError` fallback rendering the identity initial with `role="img"` and `aria-label={avatar.alt}`.

### 3. Keyboard Operability & Tab ARIA Semantics — **PASS (1 fix applied)**
- `components/TabSwitcher.tsx` implements `role="tablist"` (`aria-label="Activity platforms"`), `role="tab"`, `id`, `aria-selected`, `aria-controls`, roving `tabIndex`, and keyboard navigation for `ArrowLeft`/`ArrowUp`, `ArrowRight`/`ArrowDown`, `Home`, and `End`.
- `components/ActivityRing.tsx` provides keyboard tick navigation (`ArrowRight`/`ArrowDown`, `ArrowLeft`/`ArrowUp`, `Escape`) on the `role="group"` container and a semantic `<button type="button">` for replaying the ring animation, both with `focus-visible` outlines.
- **Fix applied (`components/activity/FlipStage.tsx`):** Guarded `role="tabpanel"`, `id`, and `aria-labelledby` with `const hasTabs = showSwitcher && panels.length > 1` so single-panel renders (where `TabSwitcher` is omitted) do not emit a dangling `aria-labelledby` reference.

### 4. Production `TODO` Strings & Error Handling — **PASS**
- `components/ActivitySection.tsx` checks `isPanelIdentifierTodo(panel)` via `lib/todo.ts`.
- `createEmptyPanelFallback` (which can produce `"TODO"` identity) is gated behind `isDevMode()` (`process.env.NODE_ENV !== "production"`).
- In production, panels with `TODO` identifiers, rejected fetches (`Promise.allSettled`), or `model.status === "empty"` are skipped; if zero panels remain, the section returns `null`.
- All configured identifiers in `data/stats.ts` are populated (no `TODO` values).

### 5. `prefers-reduced-motion` During Tab Flip — **PASS**
- `components/activity/FlipStage.tsx` combines `useReducedMotion()` and a `matchMedia("(prefers-reduced-motion: reduce)")` listener, disables `slowMotion`, shortens flip duration to `REDUCED_MOTION_FADE_MS` (`200ms`), skips mobile height animation, and uses `behavior: "auto"` for hash `scrollIntoView`.
- `CoinFlip.tsx`, `RiseBars.tsx`, `RollNumber.tsx`, and `SwapText.tsx` all replace 3D/slide/scale/count-up animations with a `200ms` opacity fade when `reducedMotion` is true.
- `ActivityRing.tsx` uses a `200ms` crossfade (`activity-ring-fade-out` / `activity-ring-fade-in`) instead of retract/extend stagger and center-number rAF rolling, and includes `motion-reduce:hover:scale-100` on the replay button.
- `ActivitySkeleton.tsx` applies `motion-reduce:animate-none` to every pulsing skeleton block.

## Verification
- Code audit completed across all owned Activity files and adjacent data/model files.
- `npx tsc --noEmit` executed after editing `components/activity/FlipStage.tsx` (results reported in summary).
- No `docs/audit/needs.md` entries required.
- No visual or behavioral changes to the hybrid 360 data flip or GitHub/LeetCode/YouTube data models.
