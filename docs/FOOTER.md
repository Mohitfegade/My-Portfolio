# Footer Guide (`#footer`)

The dark rounded studio footer lives at the bottom of `app/page.tsx` (`<Footer />`, anchored as `#footer` for smooth-scroll navigation from the top navbar and footer `SITE` column).

---

## Architecture

| File | Responsibility |
| --- | --- |
| `lib/footerConfig.ts` | Single config file for wordmark text, case, lift height, tilt angle, and neighbor ripple strength |
| `lib/footerMotion.ts` | Re-exports `useInViewOnce` from `lib/sectionMotion.ts` plus letter entrance variants, toast animation, and transition timings |
| `hooks/useFitText.ts` | Fits the Anton wordmark cleanly to container width after `document.fonts.ready` and `ResizeObserver` updates (0.5px precision) |
| `components/Footer.tsx` | Dark `#14110F` rounded top-corner shell (`12px` side margins, `32px` top radius, `1280px` max content width, 12-column top grid) |
| `components/FooterTop.tsx` | `"SAY HELLO"` label, email CTA + 56px orange circle mailto button, hover/focus `Copy` button + `1.5s` `"Copied"` toast, availability row, and `TODO` fallback |
| `components/FooterColumns.tsx` | Accessible `<nav aria-label="Footer">` with `"SITE"` smooth-scroll anchors and `"FOLLOW"` social links |
| `components/FooterWordmark.tsx` | Full-width Anton wordmark with CSS-only `:hover + sibling` and `:has(+ :hover)` neighbor ripples and `0.22em` word spacing |
| `components/WordmarkLetter.tsx` | Per-letter `motion.span` entrance + `700ms` touch tap state + alternating left/right tilt index |
| `components/FooterBottom.tsx` | `1px` rules (`FooterRule`), copyright line, and smooth/instant `"Back to top"` button |

---

## 1. Change Wordmark Name & Case (`lib/footerConfig.ts`)

Edit `lib/footerConfig.ts`:

```ts
export const WORDMARK_TEXT = "Mohit Fegade";
export const WORDMARK_CASE: WordmarkCase = "as-typed"; // "upper" | "as-typed"
```

- `"upper"` renders all-caps `"MOHIT FEGADE"`.
- `"as-typed"` preserves `"Mohit Fegade"` (or any custom string passed to `WORDMARK_TEXT`).
- Screen readers always hear the full name via `role="img"` and `aria-label="Mohit Fegade"`, while individual letter `<span>`s are `aria-hidden`.

---

## 2. Tune Hover Lift, Tilt & Neighbor Ripple (`lib/footerConfig.ts`)

```ts
export const HOVER_LIFT_EM = 0.045;
export const HOVER_TILT_DEG = 3.5;
export const NEIGHBOR_STRENGTH = 0.35;
```

- `HOVER_LIFT_EM`: upward `translateY` distance in `em` on hover.
- `HOVER_TILT_DEG`: alternating rotation angle (`-deg` on even indices, `+deg` on odd indices) around `transform-origin: 50% 90%`.
- `NEIGHBOR_STRENGTH`: fraction of lift & tilt applied via CSS-only `:hover + .wordmark-slot` and `.wordmark-slot:has(+ .wordmark-slot:hover)` to adjacent letters without changing their color.
- Under `prefers-reduced-motion: reduce`, entrance motion, lift, and tilt are disabled; hovering only transitions the letter color to `#FF6A13`.

---

## 3. Colors & Typography Tokens

| Token | Value | Usage |
| --- | --- | --- |
| Panel background | `#14110F` | Dark footer surface sitting above `#FAF7F2` page background |
| Primary text | `#FFFDF8` | Email CTA, links, wordmark resting color, availability label |
| Muted text | `#8C867E` | Section labels (`SAY HELLO`, `SITE`, `FOLLOW`), location, copyright, Back to top |
| Hairline rules | `rgba(255,253,248,0.12)` | Horizontal dividers above and below the wordmark |
| Accent | `#FF6A13` | Circular mailto button, hovered letters, hovered links, keyboard focus rings |
| Availability dot | `#3DDC84` | Solid status indicator next to `Open to internships` |

Fonts come from `app/layout.tsx`: **Anton** (`font-display`) for the wordmark, **Space Grotesk** (`font-sans`) for the email and links, and **JetBrains Mono** (`font-mono`) for labels and the copyright row.

---

## 4. Edit Email, Social URLs & Footer Links (`data/site.ts`)

Contact details and navigation anchors come from a single source of truth in `data/site.ts`:

- **Email (`socials.email`):** Set `"mailto:you@domain.com"`. If set to `"TODO"`, development builds show a dashed `TODO` reminder, and production builds hide the email block in favor of an orange `"Get in touch"` CTA linking to the first available social URL.
- **Follow links (`socials.linkedin`, `socials.github`, `socials.youtube`, `socials.instagram`):** Displayed in the `FOLLOW` column. Any URL set to `"TODO"` (`lib/todo.ts`) renders nothing in production builds and a dashed `TODO` pill in development.
- **Site links (`data/navLinks.ts`):** Add, reorder, or toggle `enabled` entries in `navLinksConfig` to update the `SITE` column, navbar, and mobile menu simultaneously.
- **Location (`siteData.location`):** Controls `"Based in {location}"` in the availability row.
