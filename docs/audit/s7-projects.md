# S7 — Projects Section & Detail Pages Audit

Scope: `components/projects/**`, `app/projects/**`, `lib/projects/**`  
Constraints preserved: analytical single-cylinder WebGL geometry, baked contact shadows, drag/wheel/keyboard gestures, shared-element overlay transition.

## Checklist Results

1. **Lazy WebGL mount & zero CLS**
   - **Finding**: `CylinderRing.tsx` mounted `createCylinderRenderer` immediately on hydration even when `#projects` was below the fold, compiling shaders, creating a WebGL context, and fetching cover textures during initial page load. Additionally, below-the-fold `ProjectCard` fallbacks (reduced-motion grid / mobile snap row) passed `priority={i === 0}`.
   - **Fix**:
     - Added an `IntersectionObserver` (`rootMargin: "500px 0px"`) gate (`shouldMountGL`) in `components/projects/CylinderRing.tsx` so WebGL context creation, shader compilation, and texture fetches defer until `#projects` is near/in viewport (with `IntersectionObserver` fallback).
     - Preserved reserved `style={{ height: `${layout.stageH}px` }}` on the stage container for zero CLS.
     - Set `priority={false}` on `ProjectCard` inside the reduced-motion grid and mobile snap row so below-the-fold images do not compete with the hero LCP image.

2. **`next/image` usage, `sizes`, `alt`, and lazy loading on `/projects/[slug]`**
   - **Hero cover** (`ProjectDetail.tsx`): `next/image` with `fill`, `priority`, `sizes="100vw"`, descriptive `alt`. Pass.
   - **Gallery grid** (`ProjectGallery.tsx`): `next/image` with `fill`, `loading="lazy"`, `sizes="(max-width: 767px) 100vw, 560px"`, descriptive `alt`. Pass.
   - **Architecture diagram** (`ProjectDetail.tsx`): Updated `sizes` from `"100vw"` to `"(max-width: 1160px) calc(100vw - 48px), 1112px"` to match the `max-w-[1160px] px-6` container.
   - **Lightbox image** (`ProjectGallery.tsx`): Updated `sizes` from `"100vw"` to `"(max-width: 1132px) calc(100vw - 32px), 1100px"` to match the `max-w-[1100px]` modal container.

3. **External links (`rel="noopener noreferrer"`)**
   - Verified all `target="_blank"` links in `ProjectDetail.tsx` (`Live demo`, `GitHub`, `Case study`, `Resume`) carry `rel="noopener noreferrer"`. Pass.

4. **No visible `TODO` text in production**
   - Verified `getVisibleProjects()` filters out empty / `TODO` titles and covers.
   - Verified `ProjectDetail.tsx` guards `dateLabel`, `role`, `team`, `duration`, `stack`, `links`, `overview`, `features`, `gallery`, `architectureSrc`, `challenges`, and `outcomes` with `isTodo()`.
   - **Fix**: Guarded `project.tagline` in `ProjectDetail.tsx` and JSON-LD `url` in `app/projects/[slug]/page.tsx` with `!isTodo(...)`.

5. **Keyboard navigation, `:focus-visible`, ARIA, `prefers-reduced-motion`**
   - Carousel stage keeps `role="group"`, `aria-roledescription="carousel"`, `aria-label="Featured projects"`, `tabIndex={0}`, and `ArrowLeft`/`ArrowRight` rotation.
   - `RingControls.tsx` keeps `role="tablist"`, `role="tab"`, `aria-selected`, and `aria-live="polite" aria-atomic="true"` announcer.
   - `prefers-reduced-motion` renders the static 3-column grid with CSS transitions disabled in `projects.css`.
   - **Fix**:
     - Replaced `focus-visible:outline-none` on the carousel stage (`CylinderRing.tsx`) with `focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FF6A13]`.
     - Added `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]` to `RingControls.tsx` tab dots, `ProjectDetail.tsx` external CTA buttons, `ProjectGallery.tsx` close button, and `ProjectOverlay.tsx` close button.

6. **WebGL errors & console warnings**
   - `cylinderWebGL.ts` handles WebGL2 with WebGL1 fallback (no NPOT mipmap warnings), binds 1×1 placeholder textures until images finish loading, gates shader logs to non-production, handles `webglcontextlost`/`webglcontextrestored`, and disposes all GPU resources cleanly. Pass.

## Verification
- `npx tsc --noEmit` — exit 0, zero errors.
- `npx eslint components/projects app/projects lib/projects` — exit 0, zero errors/warnings.

## `needs.md` Entries
- None required.
