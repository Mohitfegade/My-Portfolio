# S3 Audit — Skills Section

## Owned Files Inspected
- `components/SkillsSection.tsx`
- `components/SkillsHeader.tsx`
- `components/SkillsControls.tsx`
- `components/SkillsCanvasFrame.tsx`
- `components/SkillsList.tsx`
- `components/SkillTile.tsx`
- `components/SkillTooltip.tsx`
- `components/Vacuum.tsx`
- `components/BurstLayer.tsx`

## Read-Only Supporting Files Checked
- `data/skills.ts` (19 skill/app entries)
- `lib/skillLogos.ts`
- `data/skillLogos.generated.json`
- `hooks/useZeroGravity.ts`
- `app/page.tsx`

## Checklist Results

### 1. Space Reservation / Zero CLS
- **Canvas**: `SkillsCanvasFrame.tsx` reserves explicit responsive height (`h-[clamp(600px,78svh,660px)] sm:h-[clamp(460px,62svh,560px)]`). `SkillsSection.tsx` adds matching `min-h` and a spacer `div` with `style={{ height: layout.canvasHeight }}`.
- **Tiles**: `SkillTile.tsx` wrapper reserves explicit `width: slot.size, height: slot.size`. Added explicit HTML `width={logoSize}` and `height={logoSize}` attributes to the skill logo `<img>` (previously inline `style` only).
- **Vacuum**: `Vacuum.tsx` wrapper reserves `aspect-[3/2] w-[120px] sm:w-[160px] lg:w-[200px]`, SVG defines `viewBox="0 0 150 100"`.

### 2. Offscreen Animation Loops / rAF
- `hooks/useZeroGravity.ts` already pauses its `requestAnimationFrame` loop via `IntersectionObserver` (`threshold: 0.01`, lines 851–872) and `document.hidden` (`visibilitychange`, lines 835–848). No redundant observer added.
- `Vacuum.tsx` only mounts when `state !== "hidden"` (infinite blink/wheel/wand/dust animations stop when hidden or reduced-motion).

### 3. Images (`next/image`, `alt`, `aria-hidden`, lazy loading)
- All 19 skill logo SVGs in `public/skills/<id>/<variant>.svg` verified present on disk (**0 missing / 0 404s**).
- Skill logos are local vector `.svg` files; keeping `<img>` avoids unnecessary `next/image` SVG optimization / `dangerouslyAllowSVG` config.
- `SkillTile.tsx`: added `aria-hidden="true"`, `width={logoSize}`, `height={logoSize}`, `loading="lazy"`, and `decoding="async"` alongside existing `alt=""`.
- `Vacuum.tsx`: added `loading="lazy"` and `decoding="async"` to custom `<img>` (existing `alt=""` and `aria-hidden="true"` preserved).

### 4. Accessibility
- **Heading order**: `<section id="skills" aria-labelledby="skills-heading">` with `<h2 id="skills-heading">` in `SkillsHeader.tsx`.
- **Tablist / tabpanel**: `SkillsControls.tsx` already implements `role="tablist"`, `role="tab"`, `aria-selected`, roving `tabIndex`, and ArrowLeft/ArrowRight/Home/End keys. Added `aria-controls="skills-tabpanel"` on tabs and paired `id="skills-tabpanel" role="tabpanel" aria-labelledby={\`skills-tab-${activeTab}\`}` on the tab content wrapper in `SkillsSection.tsx`.
- **Focus & keyboard**: All interactive controls (`SkillTile`, `SkillsControls`, `SkillTooltip` links, `Vacuum` button) have `focus-visible` outlines/rings and keyboard handlers (`Enter`/`Space` on tiles, `Escape` closes tooltip).
- **Reduced motion**: Full static path across `SkillsSection` (`effectiveAutoLayout = reducedMotion || autoLayout`), `SkillsList` (visible note pill + sr-only list), `SkillTile`, `SkillsControls` (switch disabled), `SkillTooltip`, and `Vacuum` (returns `null`).
- **Contrast (exact WCAG 2.1 luminance ratios)**:
  - `#14110F` on `#FFFDF8`: **18.50:1**
  - `#14110F/80` on `#FAF7F2`: **9.79:1**
  - `#14110F/80` on `#FFFDF8`: **10.12:1**
  - `#14110F/75` on `#E9E3DA`: **7.36:1**
  - `#14110F/70` on `#FFFDF8`: **6.95:1**
  - `#14110F/65` on `#FAF7F2`: **5.76:1**
  - `#6E655C` on `#FFFDF8` (drag hint): **5.61:1**
  - `#FFFDF8` on `#14110F`: **18.50:1**
  - `#14110F` on `#FF6A13` (accent): **6.56:1**
  - All pairs pass AA (>= 4.5:1).

### 5. Asset / Console Error Check
- All 19 skill logo files exist under `public/skills/`: **0 missing**.
- **Note**: `SkillsSection.tsx` has a fallback `hasCustomVacuumImage ? "/vacuum.webp" : undefined`, while `public/vacuum.webp` does not exist on disk (actual files in `public/` are `vacuum-cleaner.webp`, `vacuum-cleanerk.png`, `vacuum-cleanerk.svg`). Currently `app/page.tsx` does not pass `hasCustomVacuumImage={true}` (it passes `customVacuumImageSrc`), so no 404 occurs in production, and the prop was kept intact for API compatibility.

### 6. Edits Made
- `components/SkillTile.tsx`: added `aria-hidden="true"`, `width={logoSize}`, `height={logoSize}`, `loading="lazy"`, `decoding="async"` on skill logo `<img>`.
- `components/SkillsControls.tsx`: added `aria-controls="skills-tabpanel"` on `role="tab"` buttons.
- `components/SkillsSection.tsx`: added `id="skills-tabpanel"`, `role="tabpanel"`, `aria-labelledby={\`skills-tab-${activeTab}\`}` on tab content wrapper.
- `components/Vacuum.tsx`: added `loading="lazy"`, `decoding="async"` on custom vacuum `<img>`.

### 7. Verification
- Initial ESLint across all 9 Skills components: exit code 0 (0 errors, 0 warnings).
- Post-edit ESLint across the 4 edited files (`SkillTile.tsx`, `SkillsControls.tsx`, `SkillsSection.tsx`, `Vacuum.tsx`): exit code 0 (0 errors, 0 warnings).
