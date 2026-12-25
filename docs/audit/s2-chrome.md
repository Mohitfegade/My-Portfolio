# S2 Audit — Chrome (Navbar, Footer, Preloader, Contact)

## Files Owned & Edited
- `components/Navbar.tsx`
- `components/MobileMenu.tsx`
- `components/FooterBottom.tsx`
- `components/preloader/Preloader.tsx`
- `components/ContactModal.tsx`

## Changes Made
1. **Navbar (`components/Navbar.tsx`)**
   - Reserved exact header height with `h-[var(--nav-height)]` (62px from `app/globals.css`) and removed vertical padding (`py-2` / `md:py-2.5`) so webfont swap (Anton / JetBrains Mono) causes zero layout shift.
   - Kept magnetic Resume button intact (`<Magnetic>`, `target="_blank"`, `rel="noopener noreferrer"`).
   - Added a `sr-only focus:not-sr-only` skip-to-content link pointing to `#main-content` inside the Navbar outer wrapper (first focusable element).
2. **Mobile Menu (`components/MobileMenu.tsx`)**
   - Confirmed existing `aria-expanded={open}`, `aria-controls={menuId}`, `role="dialog"`, `aria-modal="true"`, Escape-to-close, focus trap, and focus restoration to trigger button.
   - Added explicit `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent` classes on the open trigger, close button, nav links, and Resume CTA.
3. **Footer (`components/FooterBottom.tsx`)**
   - Added a subtle `Privacy` link (`<Link href="/privacy">`) next to the copyright text in the bottom legal line only, with matching muted mono styling and focus-visible ring.
   - Left `components/FooterWordmark.tsx` and `components/WordmarkLetter.tsx` untouched (wordmark pat sound preserved).
   - Verified external links in `components/FooterColumns.tsx` and `components/FooterTop.tsx` already include `target="_blank" rel="noopener noreferrer"`.
4. **Preloader (`components/preloader/Preloader.tsx`)**
   - Changed `<video>` from `preload="auto"` to `preload="metadata"` while preserving `muted`, `playsInline`, `autoPlay`, and `poster={PRELOADER_ASSETS.firstStill}`.
   - Verified synchronous inline gate script in `lib/preloader/handoff.ts` sets `data-preloader="on"` / `--preloader-bg: #ebe8e1` before paint on first visit and `off` on return visits / hash links / non-`/` routes (no flash before/after).
   - Verified all 5 referenced preloader assets exist in `public/preloader/` (zero 404s):
     - `preloader-first.webp`: 2,108 bytes
     - `preloader-last.webp`: 26,582 bytes
     - `preloader.mp4`: 274,054 bytes
     - `preloader.webm`: 303,732 bytes
     - `meta.json`: 78 bytes (`bg: "#ebe8e1"`, `1280x720`, `durationSec: 4.8`)
5. **Contact Modal (`components/ContactModal.tsx`)**
   - Verified client validation matches `app/api/contact/route.ts` (`name` required 1–100, `email` required ≤254, `subject` ≤160, `message` required 3–4000).
   - Verified honeypot field (`name="website"`) is wrapped in `aria-hidden="true"`, offscreen (`-left-[9999px] h-0 w-0 opacity-0`), `tabIndex={-1}`, and `autoComplete="off"`.
   - Added `role="status" aria-live="polite"` to the delivery success banner; error banner already has `role="alert"`.
   - No `target="_blank"` external links inside `ContactModal.tsx` (only `mailto:` fallback links).

## Cross-File Needs Added (`docs/audit/needs.md`)
- `app/page.tsx` owner: add `id="main-content"` (and optionally `tabIndex={-1}`) to `<main>` so the skip-to-content link in `Navbar.tsx` lands cleanly on the main landmark.
- Note: verify `/privacy` route is provided by the privacy/legal workstream so the footer `Privacy` link resolves without 404.
