# Skill Logos (`public/skills/`)

Drop official or custom flat-vector skill logos into this directory to replace the default two-letter `glyph` monograms in the `#skills` desk section.

## File Naming

Name each file `public/skills/{id}.svg`, matching the exact `id` field of the corresponding entry in `data/skills.ts`:

- `public/skills/react.svg` → `id: "react"`
- `public/skills/nextjs.svg` → `id: "nextjs"`
- `public/skills/tailwind-css.svg` → `id: "tailwind-css"`

### Current Skill IDs (`data/skills.ts`)

- **Skills (`tab: "skills"`):** `html`, `css`, `javascript`, `react`, `nextjs`, `tailwind-css`, `nodejs`, `express`, `rest-apis`, `postman`, `mongodb`, `python`, `pyside6`, `vercel`, `render`
- **Apps (`tab: "apps"`):** `claude`, `chatgpt`, `vscode`, `github`, `linkedin`, `youtube`, `instagram`, `davinci`, `spotify`

## SVG Guidelines

- **ViewBox:** `viewBox="0 0 64 64"` (square `64x64` coordinate space, centered icon with ~8–10px outer padding).
- **Format:** Single clean `.svg` file per skill (no embedded bitmaps, `<script>` tags, or gradients; flat vector paths only).
- **Contrast:** Keep fills crisp against the tile's `SKILL_PALETTE` background in `data/skills.ts`, or use `currentColor` / high-contrast monochrome fills where appropriate.

## Wiring `logo` in `data/skills.ts`

Add the `logo` property to the matching `SkillItem` in `data/skills.ts`:

```ts
{
  id: "react",
  name: "React",
  tab: "skills",
  category: "Frontend",
  color: "dustyBlue",
  glyph: "RE",
  logo: "/skills/react.svg",
}
```

## Automatic Glyph Fallback

`logo` is optional on `SkillItem` (`types/skills.ts`). If `logo` is omitted—or if a file at `/skills/{id}.svg` is missing or fails to load—`SkillTile` automatically falls back to displaying the skill's `glyph` label without breaking the layout.
