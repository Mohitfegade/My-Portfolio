# Skill Logos Guide

This guide covers adding skills, fetching official SVG logos from `thesvg.org`, configuring display styles and tile contrast tones, and replacing marks manually.

---

## Brand Usage Rules

- **Never recolor, crop, distort, or outline brand marks.** Keep every logo's official aspect ratio, geometry, and colors intact.
- When a logo does not have enough contrast on the default light tile surface, adjust the tile background via `tileTone` rather than altering the logo itself.

---

## 1. Add a New Skill (`data/skills.ts`)

Add a new `SkillItem` entry (typed in `types/skills.ts`) to the `skills` array in `data/skills.ts`:

```ts
{
  id: "react",
  name: "React",
  tab: "skills",       // "skills" | "apps"
  category: "Frontend",
  color: "dustyBlue",  // "accent" | "ink" | "terracotta" | "sage" | "dustyBlue" | "mustard"
  glyph: "RE",         // Fallback 2-letter monogram if no SVG is available
}
```

- `id`: Unique kebab-case identifier used for logo directory lookup and project matching (`lib/skillProjects.ts`).
- `tab`: `"skills"` or `"apps"`.
- `color`: Key from `SKILL_PALETTE` in `data/skills.ts` (`accent`, `ink`, `terracotta`, `sage`, `dustyBlue`, `mustard`).
- `glyph`: Short uppercase fallback label rendered whenever a logo asset is absent or fails to load.

---

## 2. Map the Logo & Fetch SVGs (`data/skillLogoMap.ts`)

1. Map the skill's `id` to its matching `thesvg.org` slug in `data/skillLogoMap.ts`.
2. Run the logo fetch script to download local SVGs and refresh generated metadata and `public/skills/ATTRIBUTION.md`:

```bash
npm run logos:fetch
```

This fetches clean local SVG files under `public/skills/{id}/`, updates `data/skillLogos.generated.json`, and regenerates the table between `<!-- BEGIN:LOGO_ATTRIBUTION_TABLE -->` and `<!-- END:LOGO_ATTRIBUTION_TABLE -->` in `public/skills/ATTRIBUTION.md`.

---

## 3. Switch `LOGO_STYLE` (`lib/skillLogoConfig.ts`)

`lib/skillLogoConfig.ts` exposes `LOGO_STYLE` to control which SVG variant is rendered globally across skill tiles:

- `"brand"` — Renders each technology's official brand-colored mark.
- `"mono"` — Renders the monochrome variant when available.

Update `LOGO_STYLE` in `lib/skillLogoConfig.ts` to switch between `"brand"` and `"mono"`.

---

## 4. Set `tileTone: "ink"` for White or Very Light Logos

By default, logo tiles sit on the warm cream surface (`"cream"`, `#FFFDF8`). For white or very light brand marks (such as `Next.js`, `Express`, or `Vercel`) that lose contrast on cream, set `tileTone: "ink"` on the skill entry in `data/skills.ts`:

```ts
{
  id: "nextjs",
  name: "Next.js",
  tab: "skills",
  category: "Frontend",
  color: "ink",
  glyph: "NX",
  tileTone: "ink", // Switches tile surface to ink (#14110F) instead of recoloring the logo
}
```

`SkillTileTone` in `types/skills.ts` accepts `"cream" | "ink"`.

---

## 5. Replace a Logo Manually (`public/skills/{id}/default.svg`)

If a skill does not have an upstream `thesvg.org` entry or you need to supply a custom flat-vector mark:

1. Place a clean, unedited SVG at `public/skills/{id}/default.svg` (where `{id}` matches the skill's `id` in `data/skills.ts`).
2. Keep the file flat-vector only (no embedded bitmaps, `<script>` tags, or gradients) with a square `viewBox` and balanced padding.
3. Do not recolor, crop, distort, or outline third-party brand marks; if contrast is low on cream, set `tileTone: "ink"` in `data/skills.ts`.
4. If no SVG is present at `public/skills/{id}/default.svg` (or if it fails to load), the tile automatically falls back to the skill's `glyph` monogram.
