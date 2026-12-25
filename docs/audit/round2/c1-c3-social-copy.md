# Round 2 Patch — C1+C3: Social Links Single Source of Truth + Final Copy

## Files Edited / Created
- `lib/url/cleanSocial.ts` (created)
- `tests/cleanSocial.test.mjs` (created)
- `data/site.ts` (edited)
- `data/story.ts` (edited)
- `docs/audit/round2/c1-c3-social-copy.md` (created)

## Changes Made

### 1. `lib/url/cleanSocial.ts`
Exported `cleanSocialUrl(raw: string): string`:
- Leaves `"TODO"` unchanged.
- Returns malformed or non-HTTP(S) URLs (such as `mailto:`) unchanged.
- Unwraps `youtube.com/redirect` (including `www.` and `m.`) URLs by extracting the `q` query parameter when it is a valid `http(s)` URL.
- Strips tracking query parameters: `igsh`, `igshid`, `utm_*`, `si`, `feature`, `fbclid`, `gclid` (case-insensitive) while preserving non-tracking query parameters.

### 2. `tests/cleanSocial.test.mjs`
Added 7 unit tests using `node:test` and `node:assert/strict` covering:
- Instagram `igsh` and `igshid` stripping
- `utm_*` stripping while preserving non-tracking params (`tab=posts`)
- YouTube `si` and `feature` stripping
- `fbclid` and `gclid` stripping
- `youtube.com/redirect` unwrapping + stripping tracking params inside target `q`
- `"TODO"` pass-through
- Clean URLs and `mailto:` pass-through

Run command: `node --test tests/cleanSocial.test.mjs`
```text
▶ cleanSocialUrl
  ✔ strips Instagram igsh and igshid params (1.6759ms)
  ✔ strips utm_* tracking params while preserving non-tracking params (0.4318ms)
  ✔ strips YouTube si and feature params (0.3836ms)
  ✔ strips fbclid and gclid params (0.3075ms)
  ✔ unwraps youtube.com/redirect links and strips tracking params from target (0.3313ms)
  ✔ returns "TODO" unchanged (0.1676ms)
  ✔ leaves already-clean URLs and mailto links unchanged (0.412ms)
✔ cleanSocialUrl (6.0887ms)
ℹ tests 7
ℹ suites 1
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 215.5355
```

### 3. `data/site.ts`
- Added `showLocationInMeta: false` on `SiteData` interface and `siteData` export (existing exports `socials`, `siteData`, `default`, and all types preserved).
- Routed all `socials` entries through `cleanSocialUrl`:
  - `github`: `"https://github.com/Mohitfegade"`
  - `linkedin`: `"https://www.linkedin.com/in/mohitfegade777/"` (was `"https://linkedin.com/in/mohit"`)
  - `youtube`: `"https://www.youtube.com/@mohitfegadeofficial"`
  - `instagram`: `"https://www.instagram.com/mohitfegadeofficial/"` (removed `?igsh=NjFxYnl0eWdmMXpr` and normalized trailing slash)
  - `email`: `"mailto:mohitfegadeofficial@gmail.com"`

### 4. `data/story.ts`
- Imported `{ socials } from "./site"`.
- Replaced all hardcoded duplicate social URLs with `socials.*` references:
  - `about.linkedinUrl` -> `socials.linkedin`
  - `youtube.channelUrl` -> `socials.youtube`
  - `chapters.instagram.profileUrl` -> `socials.instagram` (removed `?igsh=...`)
  - `chapters.linkedin.profileUrl` -> `socials.linkedin`
  - `chapters.linkedin.items[*].url` (4 items) -> `socials.linkedin`
- Replaced copy with exact C3 wording:
  - `about.oneLiner`: `"Full-stack developer pursuing B.Tech CSE and open to internships."`
  - `about.bio`: `"I'm Mohit, a full-stack developer pursuing B.Tech in Computer Science and Engineering. I build web apps end to end, from interfaces to databases and payments, with projects like Precious and GST Saathi. I'm a Google Student Ambassador and Postman Student Expert, and I'm open to internships."`
- Removed `[DRAFT] ` prefix from:
  - `chapters.instagram.note`: `"Short reels and behind-the-scenes stories."`
  - `chapters.linkedin.note`: `"Hackathons, pitches, community meetups, and what each experience taught me."`
  (Also removed the stale `// DRAFT copy — refine before launch` comments above both notes; `chapters.youtube.note` already had no `[DRAFT]` prefix in its string.)

### 5. `scripts/check-content.mjs` Verification
Command: `node scripts/check-content.mjs`
- **20 data files scanned: 0 findings** (all `[DRAFT]` tokens removed from `data/`).
- **80 built files scanned: 2 stale findings** in existing `.next/server/app/index.rsc:139` and `.next/server/app/index.segments/__PAGE__.segment.rsc:72` from the pre-patch build (`[DRAFT] Hackathons, pitches...`). Re-running `npm run build` will clear those and make `check:content` exit `0`.

## Notes / Follow-ups
- No `needs.md` entries required.
- Note: `data/story.ts` still contains `siteUrl: "TODO"`, `about.resumeUrl: "TODO"`, and `about.email: "TODO"` (not flagged by `check-content.mjs` because they are not in visible HTML; `AboutSpread.tsx` already falls back to `siteData.resume.path` and `socials.email`).
