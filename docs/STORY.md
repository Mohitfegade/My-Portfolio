# Legacy Passport Book — Story Section (`#story`)

The Story section replaces the old About bento grid in `app/page.tsx` with `<Suspense fallback={null}><StorySection /></Suspense>` (`components/story/StorySection.tsx`).

---

## 1. Editing Story Content (`data/story.ts`)

All editorial copy, social entries, and media references for the Legacy Passport Book live in `data/story.ts`.

### Draft Bio & Social Links
- **Draft bio:** Edit the bio copy in `data/story.ts` to update the narrative text shown in the passport book. Unknown or placeholder values use `"TODO"` (checked via `isTodo()` in `lib/todo.ts`).
- **Social links:** Update the Story social profile URLs in `data/story.ts` (any entry left as `"TODO"` is hidden or flagged appropriately).

### Instagram Reels & Stories
- **Reels media:** Place local reel thumbnails/media assets under `public/story/ig/` and reference them by their `/story/ig/...` public path in `data/story.ts`.
- **Stories media:** Place local story assets under `public/story/ig/stories/` and reference them by their `/story/ig/stories/...` public path in `data/story.ts`.

### LinkedIn Posts & Covers (`public/BookImg/`)
- **Post entries:** Add or edit LinkedIn post entries (title/excerpt/date/URL/cover) in `data/story.ts`.
- **Cover images:** Store cover images inside `public/BookImg/` (for example `public/BookImg/AWS1.jpg`, `public/BookImg/EnnovatexGrabit.jpg`, `public/BookImg/FlytBase1.jpg`, `public/BookImg/hacktoberfest1.jpg`) and reference them using `/BookImg/<filename>`.

### Pinning YouTube Videos (`pinnedVideoIds`)
- Add YouTube video IDs to `pinnedVideoIds` in `data/story.ts` to pin specific videos in the passport book's YouTube spread.
- `next.config.ts` already allows `i.ytimg.com` in `images.remotePatterns` so YouTube thumbnails load with `next/image`.

---

## 2. Adding a 2027 Roadmap Month (`data/roadmap.ts`)

Monthly goals and shipped milestones are defined in `data/roadmap.ts`.

1. **Add a new month entry:** Open `data/roadmap.ts` and append (or update) a 2027 month entry with the month label, planned goal/topic, and optional metadata.
2. **Mark a month as `SHIPPED`:** Once a roadmap item ships as a YouTube video, set its `videoId` field to the published YouTube video ID. Entries with a populated `videoId` resolve as `SHIPPED` and link/display the shipped video instead of remaining in a planned state.

---

## 3. Upstash Redis & Environment Variables

Community likes and view counters use a free **Upstash Redis** database accessed via REST from server-side routes/functions only.

### Create a Free Upstash Redis Database
1. Sign in to the [Upstash Console](https://console.upstash.com/) and click **Create Database**.
2. Choose a free-tier Redis database in a region close to your Vercel deployment (for example, `us-east-1` or `ap-south-1`).
3. Open the new database's **Details** page and copy the **REST URL** and **REST Token** (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).

### Generate `STORY_SALT`
Generate a random secret string (32+ characters) to salt hashed visitor IPs for rate limiting. Example using Node.js:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Local Development (`.env.local`)
1. Copy `.env.example` to `.env.local` if you have not already.
2. Add the three Story variables (never prefix them with `NEXT_PUBLIC_`):
   ```env
   UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
   UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token
   STORY_SALT=your_random_32_plus_char_secret_salt
   ```
3. Restart `npm run dev` so Next.js picks up the updated environment variables.

### Vercel (Production & Preview)
1. Open your Vercel project > **Settings > Environment Variables**.
2. Add `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `STORY_SALT`.
3. Enable all three variables for both **Production** and **Preview** environments, then redeploy.

---

## 4. Privacy & Rate Limiting (`lp_vid` & Hashed IPs)

The Legacy Passport Book interactive counters are designed to avoid storing personal data:

- **Anonymous `lp_vid` cookie:** Visitors receive an anonymous random UUID stored in the `lp_vid` cookie to deduplicate likes/interactions per browser without requiring an account, name, email, or tracking profile.
- **Hashed IP rate limiting:** Request rate limiting hashes the caller's IP address on the server with `STORY_SALT` before writing short-lived rate-limit keys to Upstash Redis. Raw IP addresses are never logged or stored in Redis.

---

## 5. Tuning Book Motion (`components/book/bookMotion.ts`)

Page-turn physics and reduced-motion behavior are centralized in `components/book/bookMotion.ts`:

- **Turn duration:** Adjust the page-flip duration constant/config to make spreads turn faster or more deliberately.
- **Stagger:** Adjust the stagger timing to control how inner page elements animate in after a spread settles.
- **Drag thresholds:** Adjust drag distance and velocity thresholds to tune how easily swipe/drag gestures trigger a page turn on touch and pointer devices.
- **Reduced-motion fade:** Adjust the reduced-motion fade configuration used when `prefers-reduced-motion: reduce` is active, replacing 3D page-turn transforms with a gentle opacity crossfade.
