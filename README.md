# Mohit — Editorial Portfolio

Editorial personal portfolio for **Mohit** (Full-stack developer · Pune, India), built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **lucide-react**.

---

## Getting Started

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+

### Install & Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:3000)
npm run dev

# 3. Create a production build
npm run build

# 4. Run production server locally
npm run start

# 5. Run ESLint checks
npm run lint
```

---

## Customization

### 1. Change the Accent Color in One Line

All accent colors across the site are driven by a single CSS custom property in `app/globals.css`:

```css
/* app/globals.css */
:root {
  --bg: #FAF7F2;
  --surface: #FFFDF8;
  --ink: #14110F;
  --accent: #FF6A13; /* <-- Change this single line to update the accent color sitewide */
}
```

### 2. Swap the Hero Portrait (`/public/portrait.png`)

- Place a transparent-background portrait image at `public/portrait.png` (recommended **4:5** aspect ratio, e.g. `800x1000` or `1200x1500` PNG).
- If `public/portrait.png` is not present or fails to load, the UI cleanly falls back to `public/portrait-fallback.svg` as configured in `data/site.ts`.

### 3. Swap the Resume PDF (`/public/resume.pdf`)

- Replace `public/resume.pdf` with your own exported CV file (keeping the filename `resume.pdf`).
- Update the caption or button label in `data/site.ts` (`siteData.resume.caption`, `siteData.resume.buttonLabel`) if the page count changes.

### 4. Update Site Copy & SEO

- **Copy, Links & Badges:** Edit `data/site.ts`.
- **SEO & Social Cards:** Edit `lib/seo.ts` and optionally set `NEXT_PUBLIC_SITE_URL` (defaults to `https://mohit.dev`) in your environment or Vercel project settings.

---

## Project Structure

```text
.
├── app/
│   ├── globals.css            # Design tokens (--bg, --surface, --ink, --accent) & z-index utilities
│   ├── layout.tsx             # Root layout, Google Fonts (Anton, Space Grotesk, JetBrains Mono), metadata
│   └── page.tsx               # Home page entry
├── components/
│   ├── CursorSpotlight.tsx    # Subtle background spotlight layer
│   ├── CustomCursor.tsx       # Custom interactive cursor
│   ├── Hero.tsx               # Full-viewport hero layout & z-index orchestration
│   ├── HeroCard.tsx           # Right-side editorial summary & credentials card
│   ├── HeroDecor.tsx          # Editorial metadata labels & framing accents
│   ├── HeroName.tsx           # Giant display name layer
│   ├── HeroPortrait.tsx       # Portrait renderer with fallback handling
│   ├── MobileMenu.tsx         # Responsive navigation drawer
│   ├── Navbar.tsx             # Top navigation bar
│   ├── ResumeCard.tsx         # Resume download trigger card
│   └── ScrollIndicator.tsx    # Scroll prompt indicator
├── data/
│   └── site.ts                # Single source of truth for portfolio copy & asset paths
├── hooks/
│   └── useMouse.ts            # Pointer tracking hook
├── lib/
│   ├── motion.ts              # Framer Motion presets & reduced-motion helpers
│   └── seo.ts                 # Next.js Metadata export (`siteMetadata`)
├── public/
│   ├── favicon.svg            # Minimal "M." editorial monogram favicon
│   ├── og-image.svg           # 1200x630 Open Graph preview image
│   ├── portrait-fallback.svg  # 4:5 editorial silhouette fallback portrait
│   └── resume.pdf             # Valid 2-page PDF placeholder CV
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Projects section (`#projects`)

The `#projects` section renders an interactive flat-vector town (`1600 x 700` logical coordinate space) where four students walk along the pavement near their project buildings (`GrabIt`, `GST platform`, `Uplog`, `OmniStore`), react to the cursor, light up their building on hover/selection, and open a detailed project drawer.

### 1. Drop Custom Student Sprites (`public/characters/student-1..4.png`)

- Place transparent-background cutout PNGs at:
  - `public/characters/student-1.png` (GrabIt)
  - `public/characters/student-2.png` (GST platform)
  - `public/characters/student-3.png` (Uplog)
  - `public/characters/student-4.png` (OmniStore)
- **Ideal dimensions:** `1000 x 1500 px` (2:3 portrait ratio), transparent background, feet resting near the bottom edge.
- If a PNG is missing, `app/page.tsx` automatically serves its matching fallback vector figure (`public/characters/placeholder-1..4.svg`) with zero 404 console errors.

### 2. Edit Project Data (`data/projects.ts`)

- Open `data/projects.ts` and replace any `"TODO: ..."` fields (`role`, `description`, `stack`, `status`, screenshot `caption`s).
- Uncomment and fill `links.live` and `links.github` inside each project entry. Any omitted or empty link automatically hides its action button in `ProjectDrawer` and `ProjectList`.
- Replace placeholder SVGs under `public/projects/` with real UI screenshots and update `screenshots[].src` if using `.png` or `.webp`.

### 3. Adjust `laptopAnchor` for Each Sprite

Each student renders a circular project sticker over its laptop lid using percentage coordinates inside `character.laptopAnchor`:

```ts
character: {
  sprite: "/characters/student-1.png",
  placeholderSprite: "/characters/placeholder-1.svg",
  laptopAnchor: { x: 64, y: 58 }, // % from left and top of the sprite box
  size: { width: 110, height: 165 },
}
```

- Increase `x` to move the sticker right, decrease `x` to move left (relative to the un-flipped sprite facing right).
- Increase `y` to move down, decrease `y` to move up.

### 4. Add a Fifth Project

1. Add a new entry to `projects` in `data/projects.ts` with a unique `id`, `building.type` (`"shop" | "office" | "cafe" | "warehouse"`), and `screenshots`.
2. Re-space `building.x` (and `building.doorX`) evenly across `SCENE_VIEWBOX.width` (`1600`, e.g. `200`, `500`, `800`, `1100`, `1400`) so each student has room to wander without crowding.
3. Drop `public/characters/student-5.png` (and optional `placeholder-5.svg`) and `public/projects/<id>-1.svg` screenshots.
4. `TownMid`, `useWanderers`, `ScenePan` (mobile snap points & dots), `ProjectList`, and `ProjectDrawer` automatically pick up the new entry.

---

## Time of day

The `#projects` town scene defaults to `"evening"` and can be switched between `"evening"` and `"day"` via the `TimeToggle` pill button in the section header, updating `[data-time]` on the scene container (`WorkSection`, `TownScene`, `TownFar`).

- **Default time (`lib/timeOfDay.ts`):** Change `DEFAULT_TIME_OF_DAY` (`"evening"` | `"day"`) to set the initial scene time on load.
- **Theme tokens (`styles/town-theme.css`, `lib/timeOfDay.ts`, `lib/colorUtils.ts`):** `[data-time="day"]` and `[data-time="evening"]` define sky, celestial, foliage, road, lamp, and atmosphere CSS custom properties, while `buildEveningBuildingCssVars()` derives evening building faces from `TOWN_PALETTE` via `mix()`.
- **Building glow states (`lib/timeOfDay.ts`, `components/BuildingGlow.tsx`):** `buildingIntensity()` maps `idle`, `hover`, `active`, and `dimmed` to `0.25/0`, `0.6`, `1.0`, and `0.1`, driving `<BuildingGlow />` back halos (at `intensity > 0.3`, max `6` total halos with the `3` streetlamps), door ground spill, window bloom, sign neon `drop-shadow`, and decorative bulbs (respecting `prefers-reduced-motion` with `200ms` transitions and no pulse/flicker).
- **Full reference:** See [`docs/TOWN.md`](docs/TOWN.md) for the complete CSS token table, glow pipeline, custom building instructions, and performance/a11y rules.

---

## Skills desk

The `#skills` section renders an interactive zero-gravity workbench where skill and app tiles drift, collide, respond to pointer/touch dragging (`200ms` press-and-hold on touch), burst floating cursor tags on click, and settle into tidy rows via the **Auto layout** switch or the vacuum cleaner (with `prefers-reduced-motion` always keeping tidy rows). See [`docs/SKILLS.md`](docs/SKILLS.md) for the full guide.

### 1. Add a Skill (`"skills"`) or App (`"apps"`)

1. Add a `SkillItem` entry (`types/skills.ts`) to `skills` in `data/skills.ts` with `tab: "skills" | "apps"`, `color` (`SKILL_PALETTE`), and fallback `glyph`.
   - Set optional `tileTone: "ink"` for white/light logos so the tile uses `#14110F` instead of `#FFFDF8`.
   - For `"apps"`, set optional `link` (`"github" | "linkedin" | "youtube" | "instagram"`) and `linkLabel` to render a CTA button inside `SkillTooltip`.
2. Map the exact `id` in `data/skillLogoMap.ts` (`SKILL_LOGO_MAP` `candidates` or `lucideFallback`) and run `npm run logos:fetch` to download local SVGs under `public/skills/{id}/`.

### 2. Set Social URLs (`data/site.ts`)

- Update `socials` (`github`, `linkedin`, `youtube`, `instagram`, `email`) in `data/site.ts`.
- Any value set to `"TODO"` is hidden in production builds and renders a dashed dev outline (`Link TODO`) in development (`lib/todo.ts`).

### 3. Edit Burst Words (`data/burstWords.ts`)

- Add or edit entries in `BURST_WORDS` keyed by the **exact `id`** from `data/skills.ts`.
- Keep every word **`<= 12` characters** and include **at most 1 self-name tag per burst**.

### 4. Switch Default Auto Layout (`lib/skillsConfig.ts`)

- Set `DEFAULT_AUTO_LAYOUT` in `lib/skillsConfig.ts`: `false` starts in **zero-gravity float** on load; `true` starts in **tidy rows** on load.

### 5. Tune Zero-Gravity Physics & Collision Radii

- **Float & wobble (`lib/physics.ts`):** Tune `stepFloat` (`minSpeed`, `maxSpeed`, `restitution`, `STEP_FRICTION`, and wobble constants `WOBBLE_STIFFNESS`, `WOBBLE_DAMPING`, `WOBBLE_TORQUE_AMP`, `MAX_ANGLE`) plus `stepLayout` (`LAYOUT_STIFFNESS`, `LAYOUT_DAMPING`).
- **Collision radius `r` & interaction (`components/SkillsSection.tsx`, `hooks/useZeroGravity.ts`):** `SkillsSection` passes `tileRadius` `38` (desktop), `34` (tablet), and `28` (mobile) into `useZeroGravity`, which also defines `INITIAL_DRIFT_MIN`/`MAX`, `FLING_MAX_SPEED`, and `TOUCH_HOLD_MS`.

---

## Burst

Clicking any skill or app tile fires a themed **Burst v2** scatter (`hooks/useMess.ts` + `components/BurstLayer.tsx`) combining `CursorTag` pills, flat-vector `<BurstGlyph />` icons, and `<LogoChip />` badges in the skill's brand tone family (`getBurstTones()` in `lib/skillColors.ts`). Inspect all 24 packs in development at `/dev/burst` (`app/dev/burst/page.tsx`).

- **Edit burst packs (`data/burstPacks.ts`):** Update `BURST_PACKS[id]` (`pills`, `glyphs`, optional `palette` hex array, and optional `arrowShare` probability). Skill pill lists live in `data/burstWords.ts` (`BURST_WORDS[id]`); app packs live directly in `data/burstPacks.ts`.
- **Add an original glyph (`components/BurstGlyph.tsx`):** Add the name to `GlyphName` (in both `components/BurstGlyph.tsx` and `data/burstPacks.ts`) and `GLYPH_NAMES`, add a `24×24` flat-vector renderer to `GLYPH_RENDERERS` supporting `color`, `accent`, and `outline`, and reference it in `BURST_PACKS`.
- **Counts & screen caps (`hooks/useMess.ts`):** `DESKTOP_COUNTS` (`12` pills + `8` glyphs + `3` logos = `23` per click) and `MOBILE_COUNTS` (`7` + `5` + `2` = `14` per click), capped at `200` desktop / `60` mobile (`DESKTOP_DEFAULT_CAP` / `MOBILE_DEFAULT_CAP`) with `300ms` FIFO fade-out.
- **Flight timing & ray-cast scatter (`hooks/useMess.ts`):** WAAPI flights run `650–900ms` with `0–70ms` stagger (`cubic-bezier(0.22, 1, 0.36, 1)`) and a `280ms` landing wobble; `pickBestRayLanding()` casts 360° rays, samples `[0.3, 1.0]` within a `16px` clip margin (`CANVAS_LAND_PAD = 16`), avoids `keepClear` rects, and maximizes distance from existing items.
- **Stationary Bezier spiral vacuum vortex (`hooks/useVacuumClean.ts`):** Clicking the bottom-right `Vacuum` pulls active items nearest-first into its left-facing nozzle along a `12`-step quadratic Bezier spiral over `1.8s–3.2s` (`MIN_SWEEP_DURATION_MS` to `MAX_SWEEP_DURATION_MS`), disabled under `prefers-reduced-motion: reduce`.

---

## Skill logos

Skill logos in `#skills` are stored locally under `public/skills/` and fetched from `thesvg.org` via:

```bash
npm run logos:fetch
```

- See [`docs/LOGOS.md`](docs/LOGOS.md) for adding skills, mapping slugs in `data/skillLogoMap.ts`, switching `LOGO_STYLE` (`"brand"` vs `"mono"`), setting `tileTone: "ink"`, and manual SVG overrides.
- See [`public/skills/ATTRIBUTION.md`](public/skills/ATTRIBUTION.md) for trademark notices, upstream licenses, and the auto-generated attribution table.

---

## Journey section (`#journey`)

The `#journey` section directly after `#projects` rises from the bottom edge as a wide rounded bar, expands into a horizontal-scrolling chapter panel cycling `#19b573` → `#dc4e2f` → `#2b54eb` → `#ebc747`, and shrinks cleanly into a borderless left `"MY JOURNEY"` capsule before `#footer` (`Chapter 03`–`05` live in production; `01`–`02` remain hidden `"TODO"` until filled), falling back to a stacked vertical card layout on mobile (`< 768px`) and `prefers-reduced-motion`. See [`docs/JOURNEY.md`](docs/JOURNEY.md) and [`public/journey/README.md`](public/journey/README.md) for the complete guide.

- **Chapters, photos & stories (`data/journey.ts`):** Fill `journeyChapters` with real stories and photos placed under `public/journey/chapter-NN/` (`1600px` long edge, WebP/JPG `< 250 KB`). Chapters marked `"TODO"` skip in production (`lib/todo.ts`), and `< 2` live chapters hide both the section and the `"Journey"` navbar link.
- **Scroll phases, capsule geometry & contrast (`lib/journeyConfig.ts`, `lib/colorUtils.ts`):** Tune `PHASE.emerge` / `PHASE.shrink`, `SPRING`, and `CHAPTER_COLORS` (`getChapterTheme()` + `node scripts/check-journey-contrast.mjs`).

---

## GitHub section (`#github`)

- See [`docs/GITHUB.md`](docs/GITHUB.md) for setting `GITHUB_TOKEN`, switching `INCLUDE_PRIVATE`, configuring `pinnedRepos` / `categories`, and the 6-hour GraphQL ISR sync & daily snapshot workflow.

---

## Footer

The dark rounded studio footer (`#footer`) renders at the bottom of `app/page.tsx` with the email CTA + copy toast, `Open to internships` availability status, `SITE` and `FOLLOW` link columns, a full-width interactive `Mohit Fegade` Anton wordmark, and a `Back to top` control. See [`docs/FOOTER.md`](docs/FOOTER.md) for full details.

- **Wordmark text, case & hover strength (`lib/footerConfig.ts`):** Configure `WORDMARK_TEXT`, `WORDMARK_CASE` (`"upper" | "as-typed"`), `HOVER_LIFT_EM`, `HOVER_TILT_DEG`, and `NEIGHBOR_STRENGTH`.
- **Contact email, location & socials (`data/site.ts` & `data/navLinks.ts`):** Update `socials` (`email`, `linkedin`, `github`, `youtube`, `instagram`), `siteData.location`, and `navLinksConfig`. Values set to `"TODO"` are automatically hidden in production (`lib/todo.ts`).

---

## Deployment

Configured for zero-config deployment on **Vercel** (`images.unoptimized: true` in `next.config.ts`). Set `NEXT_PUBLIC_SITE_URL` in your Vercel Environment Variables so canonical and Open Graph URLs resolve to your production domain.
