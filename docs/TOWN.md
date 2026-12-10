# Projects Town Scene & Time-of-Day Guide

Documentation for the `#projects` interactive town scene (`components/WorkSection.tsx`, `components/TownScene.tsx`), its `"evening"` and `"day"` theme system, building glow pipeline, and performance/accessibility rules.

---

## 1. Scene Time Overview (`"evening"` vs `"day"`)

The `#projects` scene supports two `TimeOfDay` modes defined in `lib/timeOfDay.ts`:

- **`"evening"` (default):** Six-band twilight sky (`#2B2A55` → `#F7A66B`), half sun disc on the left horizon, crescent moon and 30 seeded stars, lit skyline pinpricks, warm rim-lit trees, long skewed ground shadows (`skewX(67deg) scaleY(1.58)`), streetlamps with pavement pools and radial halos, seeded lit building windows, and delivery van headlights.
- **`"day"`:** Warm editorial sky (`#F3ECE2` → `#FAF7F2`) matching the page canvas (`--bg`), unlit skyline and streetlamps, daylight ground shadows (`skewX(49deg) scaleY(1)`), and subtle upper-left sunlight shafts. Buildings still light up smoothly on hover or selection.

### How `[data-time]` and `TimeToggle` Control the Scene

1. `WorkSection` (`components/WorkSection.tsx`) initializes `timeOfDay` state to `DEFAULT_TIME_OF_DAY` (`"evening"`).
2. The header renders `<TimeToggle />` (`components/TimeToggle.tsx`), a `40x40` rounded-full pill button (`2px` `#14110F` border, `0 3px 0 #14110F` bottom shadow, `2px` `#FF6A13` `focus-visible` outline) that swaps between `Moon` (`aria-label="Switch to day"`, `aria-pressed={true}`) and `Sun` (`aria-label="Switch to evening"`, `aria-pressed={false}`).
3. Clicking `TimeToggle` updates `timeOfDay` in `WorkSection`, announces `"Switched to evening view."` or `"Switched to day view."` via an `aria-live="polite"` region, and sets `data-time={timeOfDay}` on the scene wrapper (`WorkSection.tsx`, `TownScene.tsx`, `TownFar.tsx`).
4. `styles/town-theme.css` binds all scene CSS custom properties to `[data-time="day"]` and `[data-time="evening"]` and applies a `900ms cubic-bezier(0.22, 1, 0.36, 1)` transition across SVG shapes (excluding `[data-fast-fade="true"]` elements so interactive hover/active glow remains snappy).

---

## 2. Changing `DEFAULT_TIME_OF_DAY`

To change the initial scene time on page load, edit `DEFAULT_TIME_OF_DAY` in `lib/timeOfDay.ts`:

```ts
// lib/timeOfDay.ts
export const DEFAULT_TIME_OF_DAY: TimeOfDay = "evening"; // Set to "day" to start in daylight
```

`WorkSection`, `TownScene`, `TownMid`, `TownBuildings`, and `TownLight` all read `DEFAULT_TIME_OF_DAY` as their default.

---

## 3. CSS Custom Properties & Evening Palette Derivation

### Runtime Derivation (`lib/timeOfDay.ts` + `lib/colorUtils.ts`)

Instead of duplicating building colors manually, `buildEveningBuildingCssVars()` in `lib/timeOfDay.ts` derives evening building-face tokens directly from `TOWN_PALETTE` (`data/projects.ts`) using `mix(hexA, hexB, amount)` from `lib/colorUtils.ts`:

- **Lit building faces** (`EVENING_LIT_MIX_HEX = "#F2A56B"`, `EVENING_LIT_MIX_AMOUNT = 0.28`):
  `mix(TOWN_PALETTE.<token>, "#F2A56B", 0.28)` warms `--town-cream`, `--town-accent`, `--town-gray-light`, `--town-terracotta`, `--town-sage`, `--town-deep-sage`, `--town-dusty-blue`, `--town-mustard`, and `--town-blush`.
- **Shadow building faces** (`EVENING_SHADOW_MIX_HEX = "#2E2750"`, `EVENING_SHADOW_MIX_AMOUNT = 0.55`):
  `mix(TOWN_PALETTE.<shadowToken>, "#2E2750", 0.55)` cools `--town-gray-mid`, `--town-gray-dark`, `--town-terracotta-shadow`, `--town-sage-shadow`, `--town-deep-sage-shadow`, `--town-dusty-blue-shadow`, `--town-mustard-shadow`, and `--town-blush-shadow`.

`TownScene.tsx` attaches the resulting `CSSProperties` object (`eveningCssVars`) onto its `[data-time="evening"]` root container, overriding the static `[data-time="evening"]` fallbacks in `styles/town-theme.css` so `TOWN_PALETTE` stays the single source of truth for building colors.

### Complete CSS Custom Property Reference (`styles/town-theme.css`)

#### Sky & Celestial

| Variable | `[data-time="day"]` | `[data-time="evening"]` | Usage |
| --- | --- | --- | --- |
| `--town-sky-1` | `#F3ECE2` | `#2B2A55` | Top sky band |
| `--town-sky-2` | `#F3ECE2` | `#3E3A73` | Upper sky band |
| `--town-sky-3` | `#F7F2EA` | `#6A4C86` | Upper-mid sky band |
| `--town-sky-4` | `#F7F2EA` | `#A6598A` | Lower-mid sky band |
| `--town-sky-5` | `#FAF7F2` | `#E0766F` | Pre-horizon sky band |
| `--town-sky-6` | `#FAF7F2` | `#F7A66B` | Horizon sky band |
| `--town-sun-fill` | `#FFB36B` | `#FFB36B` | Horizon half-sun disc fill |
| `--town-sun-opacity` | `0` | `1` | Horizon sun visibility |
| `--town-moon-fill` | `#FFF3D6` | `#FFF3D6` | Upper-right crescent moon fill |
| `--town-moon-opacity` | `0` | `1` | Crescent moon visibility |
| `--town-star-fill` | `#FFF3D6` | `#FFF3D6` | Seeded sky star dot fill |
| `--town-star-opacity` | `0` | `0.92` | Seeded star opacity |

#### Clouds, Hills, Skyline & Birds

| Variable | `[data-time="day"]` | `[data-time="evening"]` | Usage |
| --- | --- | --- | --- |
| `--town-cloud-top` | `#FFFDF8` | `#7A5B8F` | Cloud upper crown |
| `--town-cloud-under` | `#E9E3DA` | `#E58F7A` | Cloud underside rim |
| `--town-cloud-mid` | `#D8D0C4` | `#B47285` | Cloud main body |
| `--town-hill-back` | `#E5DDD1` | `#5A4A78` | Distant back hill ridge |
| `--town-hill-front` | `#DCD3C5` | `#43395F` | Distant front hill ridge |
| `--town-skyline-back` | `#E5DDD1` | `#6B4D76` | Back skyline silhouettes & water tower |
| `--town-skyline-front` | `#DCD3C5` | `#7C5A82` | Front skyline silhouettes & cranes |
| `--town-skyline-window` | `#FFE9B0` | `#FFE9B0` | Distant skyline window pinpricks |
| `--town-skyline-window-opacity` | `0` | `0.85` | Skyline window visibility |
| `--town-bird-fill` | `#8E8477` | `#2B2446` | Passing swift silhouettes |

#### Core Ink, Surfaces & Building Palette Faces

| Variable | `[data-time="day"]` | `[data-time="evening"]` | Usage |
| --- | --- | --- | --- |
| `--town-bg` | `#FAF7F2` | `#2B2A55` | Scene backdrop / placeholder background |
| `--town-cream` | `#FFFDF8` | `#FBE4D1` | Cream facades, storefronts, trim, signage |
| `--town-cream-shadow` | `#E9E3DA` | `#827C8E` | Cream shadow surface |
| `--town-ink` | `#14110F` | `#1B1730` | Primary structural ink, posts, frames, roofs |
| `--town-roof-ink` | `#231E1B` | `#1B1730` | Filler roof trim & cafe pitched roof shadow |
| `--town-accent` | `#FF6A13` | `#FB7B2C` | Brand accent stripes, awnings, sign borders |
| `--town-gray-light` | `#E9E3DA` | `#ECD2BB` | Light warm gray fascia / shadow |
| `--town-gray-mid` | `#D8D0C4` | `#7A7384` | Mid gray facade / utility units |
| `--town-gray-dark` | `#BDB3A5` | `#6E6676` | Dark gray cel shadow / trims |
| `--town-terracotta` | `#C9795A` | `#D4855F` | GrabIt shop facade, brickwork, benches |
| `--town-terracotta-shadow` | `#B06346` | `#69424C` | Terracotta cel shadow face |
| `--town-sage` | `#A9B8A0` | `#BDB391` | Uplog cafe facade & foliage accents |
| `--town-sage-shadow` | `#91A387` | `#5B5F69` | Sage cel shadow face |
| `--town-deep-sage` | `#7E9275` | `#9E9772` | Deep sage accents |
| `--town-deep-sage-shadow` | `#687B60` | `#484D57` | Deep sage shadow face |
| `--town-dusty-blue` | `#9DB1C3` | `#B5AEAA` | GST office tower & solar panels |
| `--town-dusty-blue-shadow` | `#8399AE` | `#545A7A` | Dusty blue cel shadow face |
| `--town-mustard` | `#E0B25A` | `#E5AE5F` | Cafe awning, crates, filler facades |
| `--town-mustard-shadow` | `#C69A44` | `#725B4B` | Mustard cel shadow face |
| `--town-blush` | `#E8C4B0` | `#EBBB9D` | Clock tower & filler facades |
| `--town-blush-shadow` | `#D1AA94` | `#77626F` | Blush cel shadow face |

#### Trees & Windows

| Variable | `[data-time="day"]` | `[data-time="evening"]` | Usage |
| --- | --- | --- | --- |
| `--town-tree-back` | `#7E9275` | `#3B4958` | Tree back canopy layer |
| `--town-tree-front` | `#A9B8A0` | `#4F626A` | Tree front canopy layer |
| `--town-tree-shadow` | `#687B60` | `#2B3544` | Tree right-side shadow |
| `--town-tree-rim` | `#FFFDF8` | `#F2A56B` | Warm left-edge rim highlight on trees |
| `--town-tree-rim-opacity` | `0` | `0.55` | Tree rim highlight opacity |
| `--town-window-unlit` | `#14110F` | `#2A2442` | Unlit window glass fill |
| `--town-window-lit` | `#FCD34D` | `#FFC76B` | Lit window glass fill |
| `--town-window-core` | `#FDE68A` | `#FFE9B0` | Inner bright window core, door spill, bulbs |
| `--town-window-tv` | `#8FB4FF` | `#8FB4FF` | Cool blue TV glow in selected filler windows |

#### Ground, Road, Shadows, Lamps & Atmosphere

| Variable | `[data-time="day"]` | `[data-time="evening"]` | Usage |
| --- | --- | --- | --- |
| `--town-pavement` | `#E9E3DA` | `#6E5F78` | Sidewalk base strip |
| `--town-pavement-seam` | `#D8D0C4` | `#5B4E66` | Sidewalk expansion joints |
| `--town-pavement-curb` | `#D8D0C4` | `#54475F` | Curb top edge |
| `--town-pavement-curb-shadow` | `#BDB3A5` | `#3E3349` | Curb underside shadow |
| `--town-road` | `#26211E` | `#2B2630` | Foreground road asphalt |
| `--town-road-edge` | `#14110F` | `#1B1730` | Road curb shadow & depth strip |
| `--town-road-dash` | `#FFFDF8` | `#D8C7CE` | Dashed center line |
| `--town-crosswalk` | `#FFFDF8` | `#D8C7CE` | Zebra crosswalk stripes |
| `--town-shadow-color` | `#14110F` | `#2E2750` | Cast shadow fill for props & buildings |
| `--town-shadow-opacity` | `0.09` | `0.35` | Street prop cast shadow opacity |
| `--town-ground-shadow-opacity` | `0.06` | `0.35` | Building cast shadow opacity (`TownLight`) |
| `--town-lamp-head` | `#FFFDF8` | `#FFE9B0` | Streetlamp & bus stop bulb head |
| `--town-lamp-glow` | `#FFD38A` | `#FFD38A` | Lamp halo, van headlight cone & tea lantern glow |
| `--town-lamp-halo-opacity` | `0` | `0.5` | Lamp halo & lantern spill opacity |
| `--town-light-pool` | `#F2B97A` | `#F2B97A` | Streetlamp pavement pool fill |
| `--town-light-pool-opacity` | `0` | `0.35` | Streetlamp pavement pool opacity |
| `--town-shaft-fill` | `#FFFDF8` | `#FFB36B` | Diagonal sun/dusk light shafts |
| `--town-shaft-opacity` | `0.06` | `0.06` | Base shaft opacity (scaled per shaft) |
| `--town-dusk-overlay` | `#4A3A78` | `#4A3A78` | Full-scene `mix-blend-mode: multiply` dusk tint |
| `--town-dusk-opacity` | `0` | `0.1` | Dusk tint overlay opacity |
| `--town-vignette-fill` | `#14110F` | `#1B1730` | Stepped edge vignette strips |
| `--town-vignette-opacity` | `0.045` | `0.16` | Vignette strip base opacity |
| `--town-glow-active` | `#FFB347` | `#FFB347` | `<BuildingGlow />` back halo & ground spill |
| `--town-neon-accent` | `#FF6A13` | `#FF6A13` | Active `<BuildingSign />` `drop-shadow` color |
| `--town-headlight-opacity` | `0` | `0.85` | Passing delivery van headlight beams |
| `--town-dimmed-shade-opacity` | `0` | `0.14` | Darkened shade overlay on `"dimmed"` buildings |

---

## 4. Building Glow States & `<BuildingGlow />`

### State Resolution & `buildingIntensity()`

`WorkSection` computes each project's `BuildingGlowState` via `resolveBuildingState(projectId, hoveredId, selectedId)` in `lib/timeOfDay.ts`:

- If a project is selected (`selectedId !== null`): the selected project is **`"active"`** and all other projects are **`"dimmed"`**.
- Otherwise, if hovered (`hoveredId === projectId`): **`"hover"`**.
- Otherwise: **`"idle"`**.

`buildingIntensity(state, time)` maps each state to a normalized `[0..1]` intensity:

| State | Day Intensity | Evening Intensity | Effect Summary |
| --- | --- | --- | --- |
| `"idle"` | `0` | `0.25` | Day: unlit. Evening: seeded ~70% windows lit, subtle sign border & bulb idle warmth; no back halo. |
| `"hover"` | `0.6` | `0.6` | All windows lit (`coreOpacity: 0.5`), back halo appears, door spill + bulbs brighten (`0.55`). |
| `"active"` | `1.0` | `1.0` | Full back halo, bright window cores (`0.95`), strong door spill (`0.9`), neon sign `drop-shadow`, `.town-glow-pulse`. |
| `"dimmed"` | `0.1` | `0.1` | Reduced decorative warmth (`0.1`), no back halo, and evening dimmed shade overlay (`--town-dimmed-shade-opacity: 0.14`). |

### How `<BuildingGlow />` and Building Sub-Layers Compose

Each building in `components/TownBuildings.tsx` renders `<BuildingGlow />` (`components/BuildingGlow.tsx`) twice—once with `layer="back"` behind the building geometry and once with `layer="front"` above the facade—plus interactive sub-components:

1. **Back Halo (`layer="back"`):** Renders a radial-gradient `<ellipse>` (`rx = w * 1.3`, `ry = max(h * 0.95, w * 0.75)`) only when `intensity > 0.3` (`HALO_THRESHOLD`), so only `"hover"` (`0.6`) and `"active"` (`1.0`) emit a back halo (`opacity: 0.55 * intensity`).
2. **Door Ground Spill (`layer="back"` + `<DoorWarmLight />`):** `<BuildingGlow />` draws a trapezoidal spill polygon (`opacity: 0.26 * intensity`) and elliptical pavement pool (`opacity: 0.34 * intensity`) at `doorX`. `<DoorWarmLight />` adds an entrance threshold light bar and downward cone (`getDoorWarmOpacity`: `0.9` active, `0.55` hover, `0.18` evening idle, `0.08` evening dimmed, `0` day).
3. **Window Bloom & Lit Panes (`layer="front"` + `<LitWindow />` / `<LitWindowPath />`):** `layer="front"` renders expanded (`+3px` padding) `var(--town-window-core)` bloom rects over `windows[]` at `opacity: 0.22 * intensity`. Individual panes use `getWindowLighting()` (using deterministic `isSeededWindowLit(seed, 0.7)` for evening `"idle"`/`"dimmed"`).
4. **Sign Neon `drop-shadow` (`<BuildingSign />`):** Scales its outer accent halo (`0.34` active, `0.24` hover, `0.14` evening idle, `0.08` evening dimmed, `0` day) and accent border (`1`, `0.85`, `0.5`, `0.25`, `0`). When `"active"`, it adds `filter: drop-shadow(0 0 6px var(--town-neon-accent, #FF6A13))` and `.town-glow-pulse`.
5. **Bulbs & Decorative Lights (`getDecorLightOpacity`):** `1` (active), `0.55` (hover), `0.25` (evening idle), `0.1` (evening dimmed), `0` (day) drive GrabIt's awning bulbs, GST's floor/canopy light strips, Uplog's hanging patio string lights, and OmniStore's loading door bar & sconces.

---

## 5. Adding a New Project Building

### Option A: Reuse an Existing Building Archetype (`"shop" | "office" | "cafe" | "warehouse"`)

1. Append a new `Project` entry to `projects` in `data/projects.ts` with a unique `id`, `name`, `oneLiner`, `description`, `role`, `stack`, `links`, `status`, `color`, `building` (`type`, `x`, `doorX`), `character`, and `screenshots`.
2. Re-space `building.x` (and `building.doorX`) evenly across `SCENE_VIEWBOX.width` (`1600`, e.g. `200`, `500`, `800`, `1100`, `1400`) so buildings and students have space without overlapping.
3. `TownBuildings`, `TownMid`, `TownScene`, `useWanderers`, `ScenePan`, `ProjectList`, and `ProjectDrawer` automatically pick up the new project.

### Option B: Create a Custom Building Silhouette

1. Add your new literal key to `BuildingType` in `types/work.ts` and assign it in `data/projects.ts`.
2. In `components/TownBuildings.tsx`:
   - Add a `get<Name>GlowSpec(doorOffset): BuildingGlowSpec` helper defining bounding box (`x`, `y`, `w`, `h`), `doorX`, and `windows: GlowWindowRect[]` in local coordinates centered around `x = 0` with ground at `BASELINE_Y = 520`.
   - Implement `<YourBuilding project state timeOfDay reducedMotion />` following the existing components:
     - Call `buildingIntensity`, `getDecorLightOpacity`, `getDoorWarmOpacity`, and `getWindowLighting`.
     - Render `<BuildingGlow ... layer="back" />` first, then facade shapes using `--town-*` CSS variables, `<LitWindow />`/`<LitWindowPath />`, `<BuildingSign />`, `<DoorWarmLight />`, a `[data-dim-shade="true"]` overlay (`opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0`), and `<BuildingGlow ... layer="front" />` last.
   - Add a `case "<your-type>":` branch to `renderProjectBuilding()`.
3. Optionally add a matching entry in `BUILDING_SHADOWS` inside `components/TownLight.tsx` (`x = building.x - w / 2`, `width = w`) for its ground cast shadow.

---

## 6. Performance & Accessibility Rules

- **Transform & opacity animations only:** Motion across layers, clouds, birds, cafe steam, passing delivery van, lamp flicker, and glow states animates `transform` and/or `opacity` only (theme switches transition flat SVG `fill`, `stroke`, and `stop-color`).
- **`will-change: opacity`:** Applied on `<BuildingGlow />` halo, ground spill, and window bloom shapes (`components/BuildingGlow.tsx`), `.town-glow-pulse` (`styles/town-theme.css`), and `<TownLamps />` pools, halos, and bulb blooms (`components/TownLamps.tsx`).
- **Maximum `6` simultaneous glow halos on screen:** At most `3` streetlamp radial-gradient halos (`TownLamps.tsx`, `LAMP_POST_XS = [96, 790, 1504]`) plus the hovered and/or active building halo (`BuildingGlow.tsx` skips rendering its radial halo whenever `intensity <= 0.3`, so `idle` and `dimmed` buildings render zero back halos).
- **Zero animated blur/filters:** No animated `filter: blur(...)` or SVG `<feGaussianBlur>` filters are used anywhere in the town scene. Glow halos and pavement pools use flat `<radialGradient>` fills, and `BuildingSign` only toggles a static `drop-shadow(0 0 6px var(--town-neon-accent, #FF6A13))` on active state change.
- **`prefers-reduced-motion`:**
  - `styles/town-theme.css` forces all `[data-time]` SVG transitions to `200ms !important` and turns off `.town-glow-pulse` (`animation: none !important`).
  - `BuildingGlow` uses `200ms` opacity transitions and disables pulsing; `TownLamps` lights all three lamps immediately without stagger and disables the 14s flicker animation.
  - No twinkle, flicker, fireflies, glow pulse, cloud drift, bird flights, steam wisps, or delivery van loops run when reduced motion is enabled, and `ScenePan` scrolls immediately (`behavior: "auto"`).
- **Keyboard & screen-reader support:** `TimeToggle` is a native `<button>` with dynamic `aria-label`, `aria-pressed`, and `2px` `#FF6A13` `focus-visible` outline; `WorkSection` announces mode switches via `aria-live="polite"`; decorative SVG scene layers carry `aria-hidden="true"` and `pointer-events: none`.
