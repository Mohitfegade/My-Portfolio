# R6 — Contrast & Tokens Report (Round 2)

## Summary

Added `--accent-text: #C2410C` to `:root` in [app/globals.css](file:///d:/MSFPortfolio/app/globals.css) and updated low-contrast small text colors in [components/projects/ProjectDetail.tsx](file:///d:/MSFPortfolio/components/projects/ProjectDetail.tsx) so all text on `/projects/*` meets WCAG AA (`>= 4.5:1` for normal text). Brand `#FF6A13` is preserved for fills, borders, focus rings, decoration, and text on the dark `#14110F` band (where it already achieves `6.56:1`).

## Files Inspected / Edited

- [app/globals.css](file:///d:/MSFPortfolio/app/globals.css) — added `--accent-text: #C2410C;` in `:root`.
- [components/projects/ProjectDetail.tsx](file:///d:/MSFPortfolio/components/projects/ProjectDetail.tsx) — replaced low-contrast small `#FF6A13` text on `#FFFDF8`/`#FAF7F2` with `text-[var(--accent-text)]` and bumped `#14110F/55` (and `#14110F/60` outcomes label for consistency) to `text-[#14110F]/70`.
- [components/projects/ProjectOverlay.tsx](file:///d:/MSFPortfolio/components/projects/ProjectOverlay.tsx) — inspected; no low-contrast text (close button is `#14110F` on `#FFFDF8/95` with `#14110F` -> `#FFFDF8` hover). No edits needed.
- [app/projects/[slug]/page.tsx](file:///d:/MSFPortfolio/app/projects/[slug]/page.tsx) — inspected; server wrapper delegating directly to `ProjectDetail`. No edits needed.

## Measured WCAG 2.1 Contrast Ratios (Node calculation with alpha compositing)

| Element / Context | Before | Before Ratio | Status | After | After Ratio | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Fact `<dt>` labels (Role, Team, Duration, Date) on `#FAF7F2` | `#14110F/55` | **4.07:1** | FAIL (large only) | `#14110F/70` | **6.82:1** | PASS AA |
| "Problem" label on `#FFFDF8` | `#FF6A13` | **2.82:1** | FAIL | `var(--accent-text)` (`#C2410C`) | **5.09:1** | PASS AA |
| "Solution" label on `#FFFDF8` | `#14110F/55` | **4.14:1** | FAIL (large only) | `#14110F/70` | **6.95:1** | PASS AA |
| Key feature indices (`01`, `02`, ...) on `#FFFDF8` | `#FF6A13` | **2.82:1** | FAIL | `var(--accent-text)` (`#C2410C`) | **5.09:1** | PASS AA |
| Outcomes labels on `#FFFDF8` | `#14110F/60` | **4.91:1** | PASS AA | `#14110F/70` | **6.95:1** | PASS AA |
| Prev / Next nav hover text on `#FAF7F2` | `#FF6A13` | **2.68:1** | FAIL | `var(--accent-text)` (`#C2410C`) | **4.85:1** | PASS AA |
| Token `--accent-text` on `#FAF7F2` | `#FF6A13` | **2.68:1** | FAIL | `#C2410C` | **4.85:1** | PASS AA |
| "Let's talk" label on `#14110F` (unchanged) | `#FF6A13` | **6.56:1** | PASS AA | `#FF6A13` | **6.56:1** | PASS AA |
| Live demo / Contact buttons (unchanged) | `#14110F` on `#FF6A13` | **6.56:1** | PASS AA | `#14110F` on `#FF6A13` | **6.56:1** | PASS AA |
| Body copy on `#FFFDF8` (unchanged) | `#14110F/85` | **12.15:1** | PASS AA | `#14110F/85` | **12.15:1** | PASS AA |

## Verification

- `npx eslint components/projects/ProjectDetail.tsx components/projects/ProjectOverlay.tsx 'app/projects/[slug]/page.tsx'` — exit `0` (0 errors, 0 warnings).
- `needs.md` entries added: none.
- Visual/behavioral differences: small orange text on light surfaces uses slightly deeper burnt orange (`#C2410C`) and muted small labels are slightly darker (`#14110F/70`). Layout, spacing, card design, buttons, and dark band styling are unchanged.
