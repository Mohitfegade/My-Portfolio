# Skills Desk Guide

Documentation for configuring, extending, and tuning the `#skills` interactive workbench (`components/SkillsSection.tsx`).

Under `prefers-reduced-motion: reduce`, zero-gravity drift, burst tags, and the vacuum sweep are disabled and tiles remain in tidy rows (`effectiveAutoLayout = reducedMotion || autoLayout`).

---

## 1. Add a Skill (`"skills"`) or App (`"apps"`)

### Step 1: Add an entry in `data/skills.ts`

Append a `SkillItem` (typed in `types/skills.ts`) to the `skills` array in `data/skills.ts`:

```ts
// Skill example (tab: "skills")
{
  id: "vercel",
  name: "Vercel",
  tab: "skills",       // "skills" | "apps"
  category: "Deployment",
  color: "ink",        // "accent" | "ink" | "terracotta" | "sage" | "dustyBlue" | "mustard"
  glyph: "VC",         // Fallback uppercase monogram when no SVG is available
  tileTone: "ink",     // Optional: "cream" (default) | "ink"
}

// App example (tab: "apps")
{
  id: "github",
  name: "GitHub",
  tab: "apps",
  category: "Code",
  color: "ink",
  glyph: "GH",
  link: "github",            // Optional: "github" | "linkedin" | "youtube" | "instagram"
  linkLabel: "Visit my GitHub", // Optional custom CTA label in SkillTooltip
}
```

Field reference:
- `id`: Unique kebab-case identifier used as the key in `data/skillLogoMap.ts`, `data/burstWords.ts`, and `lib/skillProjects.ts`.
- `tab`: `"skills"` (default active tab) or `"apps"`.
- `color`: Key from `SKILL_PALETTE` in `data/skills.ts` (`accent`, `ink`, `terracotta`, `sage`, `dustyBlue`, `mustard`).
- `glyph`: Short uppercase fallback label rendered if no SVG logo or Lucide fallback resolves.
- `tileTone` (optional): Set `tileTone: "ink"` for white or very light brand marks (such as `Vercel`) so the tile surface uses `#14110F` instead of `#FFFDF8` without recoloring the mark.
- `link` & `linkLabel` (optional, for `"apps"`): `link` references a key on `socials` in `data/site.ts` (`"github" | "linkedin" | "youtube" | "instagram"`). `linkLabel` overrides the default `"Visit my <name>"` button text in `SkillTooltip`.

### Step 2: Map the logo in `data/skillLogoMap.ts` and fetch SVGs

Add the skill's `id` to `SKILL_LOGO_MAP` in `data/skillLogoMap.ts` with `thesvg.org` slug `candidates` (and an optional `lucideFallback` of `"Network" | "Webhook" | "Binary" | "Code2"` for conceptual skills):

```ts
export const SKILL_LOGO_MAP: Record<string, SkillLogoMapEntry> = {
  vercel: { candidates: ["vercel"] },
  "rest-apis": { candidates: [], lucideFallback: "Network" },
};
```

Then run:

```bash
npm run logos:fetch
```

This downloads clean local SVGs under `public/skills/{id}/`, updates `data/skillLogos.generated.json`, and refreshes `public/skills/ATTRIBUTION.md`. For manual overrides or switching `LOGO_STYLE` (`"brand"` vs `"mono"`), see [`docs/LOGOS.md`](LOGOS.md).

### Step 3: Project matching (`lib/skillProjects.ts`)

For `"skills"` items, `getProjectsForSkill` (`lib/skillProjects.ts`) matches non-TODO entries in `data/projects.ts` (`project.stack`) against `skill.id`, `skill.name`, and `SKILL_ALIASES`. Add an entry to `SKILL_ALIASES` if a project's stack string uses a shorthand name.

---

## 2. Set Social URLs (`data/site.ts`)

App link tooltips (`SkillTooltip`) and tile badges read URLs from the `socials` object in `data/site.ts`:

```ts
export const socials: Record<SocialPlatform, string> = {
  github: "https://github.com/Mohitfegade",
  linkedin: "https://linkedin.com/in/mohit",
  youtube: "https://www.youtube.com/@mohitfegadeofficial",
  instagram: "https://www.instagram.com/mohitfegadeofficial?...",
  email: "mailto:mohit@example.com",
};
```

Placeholder handling via `lib/todo.ts` (`isTodo`, `shouldRenderTodoValue`):
- Setting any social value to `"TODO"` (or `"TODO: ..."`) **hides** the link/card in production builds (`NODE_ENV === "production"`).
- In development (`npm run dev`), it renders a subtle dashed outline (`TODO_DEV_OUTLINE_CLASS` with a `"Link TODO"` badge) so unfinished links remain visible while building.

---

## 3. Edit Burst Packs & Words (`data/burstPacks.ts`, `data/burstWords.ts`, `components/BurstGlyph.tsx`)

Burst v2 (`hooks/useMess.ts` + `components/BurstLayer.tsx`) spawns a themed mix of floating `CursorTag` pills, flat-vector `<BurstGlyph />` shapes, and circular `<LogoChip />` badges whenever a tile is clicked. Preview all 24 packs live in development at `/dev/burst` (`app/dev/burst/page.tsx`, 404 in production).

### Edit a burst pack (`data/burstPacks.ts`)

`BURST_PACKS` in `data/burstPacks.ts` maps each skill or app `id` from `data/skills.ts` to a `BurstPack`:

```ts
export interface BurstPack {
  pills: string[];      // Short labels for CursorTag pills (Skills reuse BURST_WORDS from data/burstWords.ts)
  glyphs: GlyphName[];  // Original flat-vector SVG glyph names from components/BurstGlyph.tsx
  palette?: string[];   // Optional hex overrides (otherwise derived via getBurstTones() in lib/skillColors.ts)
  arrowShare?: number;  // Optional fraction (0..1) of pills rendered with multiplayer cursor arrows
}
```

- **Skills (`tab: "skills"`):** Edit word lists in `data/burstWords.ts` (`BURST_WORDS[id]`) and glyph/palette settings in `data/burstPacks.ts` (`BURST_PACKS[id]`).
- **Apps (`tab: "apps"`):** Edit `pills`, `glyphs`, `palette`, and `arrowShare` directly inside `BURST_PACKS[id]` in `data/burstPacks.ts` (for example, `instagram` sets `palette: ["#E1306C", "#833AB4", "#F77737"]`; `github` and `linkedin` set `arrowShare: 0.3`).
- Keep pill strings concise (ideally `<= 12–14` characters) and include at most **1 self-name tag** per burst (`SKILLS_COPY.tagLabels`). If an `id` is missing, `getBurstPack(id, fallbackName)` falls back to `{ pills: [fallbackName ?? id], glyphs: ["star4", "circle"] }`.

### Add an original glyph (`components/BurstGlyph.tsx`)

1. Add the new identifier to `GlyphName` in **both** `components/BurstGlyph.tsx` and `data/burstPacks.ts`, and append it to `GLYPH_NAMES` in `components/BurstGlyph.tsx`.
2. Add a flat-vector `24×24` renderer (`viewBox="0 0 24 24"`, zero gradients) to `GLYPH_RENDERERS` in `components/BurstGlyph.tsx`, using `filledShapeProps(color, outline)` for solid paths and `<StrokedPath />` for stroked geometry so `accent` and the `1.5px` ink `outline` mode work automatically.
3. Reference the new `GlyphName` in one or more `BURST_PACKS[id].glyphs` arrays in `data/burstPacks.ts`.

### Per-click counts, screen caps, flight timing & ray-cast scatter (`hooks/useMess.ts`)

| Constant / Parameter | Default (`hooks/useMess.ts`) | Behavior |
| --- | --- | --- |
| `DESKTOP_COUNTS` | `{ pill: 12, glyph: 8, logo: 3 }` (`23` total) | Items spawned per click on desktop/tablet, interleaved radially via `buildInterleavedKinds()` |
| `MOBILE_COUNTS` | `{ pill: 7, glyph: 5, logo: 2 }` (`14` total) | Items spawned per click on mobile |
| `DESKTOP_DEFAULT_CAP` / `MOBILE_DEFAULT_CAP` | `200` / `60` | Maximum active burst items on screen (overridable via `useMess({ maxTags })`); oldest items retire FIFO with a `300ms` (`EXIT_FADE_MS`) fade-out |
| Pill style mix (`buildPillStyles`) | `55%` solid / `25%` ink / `20%` outline | Colored with `getBurstTones(id)` (`[base, +35% tint, -25% shade]`, WCAG-checked text colors) |
| Flight duration & stagger | `650–900ms`, `0–70ms` stagger | Web Animations API (`el.animate`) along `cubic-bezier(0.22, 1, 0.36, 1)` (`FLIGHT_EASING`) with `160–340°` spin and `1.18×` mid-flight scale pop |
| Landing wobble | `280ms` (`WOBBLE_DURATION_MS = 280`) | Post-flight `ease-out` micro-oscillation (`+5°` / `-3°`) to resting tilt (`±18°`) |
| Ray-cast scatter (`pickBestRayLanding`) | `[0.3, 1.0]` ray fraction, `16px` clip margin (`CANVAS_LAND_PAD`) | Casts 360° rays (`CANVAS_RAY_PAD = 20`), samples `6` candidates along `[0.3, 1.0]` (`12` across `[0.08, 1.0]` fallback), excludes `keepClear` rects (`KEEP_CLEAR_PAD = 12`), and picks the point maximizing min distance to existing items |

### Stationary Bezier spiral vacuum vortex (`hooks/useVacuumClean.ts`)

When burst items are on screen, `Vacuum` (`components/Vacuum.tsx`) rests in the bottom-right corner (`getStationaryVacuumCoords()` places the left-facing nozzle at `vacuumCenterX - w * 0.42`). Clicking it triggers `startClean()` in `hooks/useVacuumClean.ts`:

- **Adaptive sweep duration:** Scales between `1.8s` and `3.2s` (`MIN_SWEEP_DURATION_MS = 1800`, `MAX_SWEEP_DURATION_MS = 3200`, `SWEEP_ITEM_BASELINE = 25`, `SWEEP_ITEM_SPAN = 175`).
- **Spiral Bezier path (`buildVortexKeyframes`):** Items are sorted nearest-to-nozzle first and animated with WAAPI (`500–900ms` per item, `ease-in`) across `12` quadratic Bezier steps (`BEZIER_STEPS = 12`) with alternating perpendicular swirl (`clamp(len * 0.28, 36, 130)`), `240–420°` spin, and shrinking scale (`1 - t^1.45`) into the nozzle.
- **Reduced motion:** When `prefers-reduced-motion: reduce` is active, `useMess` skips spawns/flights and `Vacuum` does not render (`useVacuumClean` clears immediately if called).

---

## 4. Switch Default Auto Layout State (`lib/skillsConfig.ts`)

Control the initial canvas mode via `DEFAULT_AUTO_LAYOUT` in `lib/skillsConfig.ts`:

```ts
// Set to true to start in tidy rows.
export const DEFAULT_AUTO_LAYOUT = false;
```

- `false` (default): Starts in **zero-gravity float** mode on load (tiles drift, collide, and can be dragged/flung; touch drag activates after a `200ms` press-and-hold with `touch-action: pan-y` preserved for page scrolling).
- `true`: Starts arranged in **tidy rows** (`computeAutoLayout` in `hooks/useAutoLayout.ts`) on load, while still allowing visitors to toggle the **Auto layout** switch off.

---

## 5. Tune Zero-Gravity Physics (`lib/physics.ts`, `components/SkillsSection.tsx`, `hooks/useZeroGravity.ts`)

### Float simulation (`stepFloat` in `lib/physics.ts`)

`stepFloat(bodies, dt, bounds, opts)` advances tile positions, wall bounces, circle-circle collisions, and angular wobble:

| Parameter / Constant | Where | Default | Effect |
| --- | --- | --- | --- |
| `minSpeed` (`opts.minSpeed`) | `lib/physics.ts` (`DEFAULT_MIN_SPEED = 8`) / `hooks/useZeroGravity.ts` (`INITIAL_DRIFT_MIN = 10`) | `10` px/s (passed by `useZeroGravity`) | Minimum drift speed; slow bodies are gently re-energized toward this floor |
| `maxSpeed` (`opts.maxSpeed`) | `lib/physics.ts` (`DEFAULT_MAX_SPEED = 140`) / `hooks/useZeroGravity.ts` (`FLING_MAX_SPEED = 420`) | `420` px/s (passed by `useZeroGravity`) | Upper speed cap after flings or collisions |
| `restitution` (`opts.restitution`) | `lib/physics.ts` (`DEFAULT_RESTITUTION = 0.9`) / `hooks/useZeroGravity.ts` (`0.9`) | `0.9` | Elasticity of wall and tile-to-tile bounces (`0` = inelastic, `1` = perfectly elastic) |
| `STEP_FRICTION` | `lib/physics.ts` | `0.999` | Per-frame (60 Hz normalized) velocity damping |
| Wobble constants | `lib/physics.ts` | `WOBBLE_STIFFNESS = 8`, `WOBBLE_DAMPING = 2.4`, `WOBBLE_TORQUE_AMP = 10`, `MAX_ANGULAR_VELOCITY = 12`, `MAX_ANGLE = 25` | Spatial sine torque and spring restoring force keeping tile tilt within `±25°` |
| Layout spring (`stepLayout`) | `lib/physics.ts` | `LAYOUT_STIFFNESS = 120`, `LAYOUT_DAMPING = 22` | Critically damped spring pulling tiles back into tidy row slots |

### Collision radius `r` (`components/SkillsSection.tsx` & `hooks/useZeroGravity.ts`)

`components/SkillsSection.tsx` computes the responsive collision radius `tileRadius` from the active layout breakpoint (`hooks/useAutoLayout.ts`) and passes it into `useZeroGravity`:

- **Desktop** (`>= 768px`, `64px` tiles): `r = 38`
- **Tablet** (`>= 520px`, `56px` tiles): `r = 34`
- **Mobile** (`< 520px`, `52px` tiles): `r = 28`

Inside `hooks/useZeroGravity.ts`, each physics `Body` uses `r: resolvedRadius` (falling back to `resolvedTileSize / 2` where `DEFAULT_TILE_SIZE = 64` if `tileRadius` is omitted). You can also adjust initial drift speeds (`INITIAL_DRIFT_MIN = 10`, `INITIAL_DRIFT_MAX = 22`), float toggle impulse (`FLOAT_IMPULSE_MIN = 25`, `FLOAT_IMPULSE_MAX = 45`), hover pin timing (`HOVER_EASE_MS = 200`, `HOVER_POST_LEAVE_MS = 400`), and touch drag hold (`TOUCH_HOLD_MS = 200`) in `hooks/useZeroGravity.ts`.

---

## 6. Copy, Vacuum Asset & Motion Presets

- **UI copy (`data/skills.ts`):** `SKILLS_COPY` holds section headings, tab labels, `"DRAG ME"`, `"USED IN"`, vacuum speech bubbles, and `tagLabels`.
- **Vacuum image (`app/page.tsx`):** Drop a transparent cutout at `public/vacuum.webp` or `public/vacuum.png` (nozzle pointing left); otherwise `Vacuum` renders its built-in flat-vector SVG.
- **Framer Motion presets (`lib/skillsMotion.ts`):** Adjust `TILE_SPRING`, `TAG_SPRING`, `VACUUM_SPRING`, and `TAB_PILL_SPRING`.
- **Burst cap (`hooks/useMess.ts`):** Defaults to `200` items on desktop/tablet (`DESKTOP_DEFAULT_CAP`) and `60` on mobile (`MOBILE_DEFAULT_CAP`), or override via `useMess({ maxTags })`.
