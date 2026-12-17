# Activity & Stats Section

The multi-platform Activity section aggregates server-side stats across GitHub, LeetCode, and YouTube with a 6-hour Incremental Static Regeneration cycle (`next: { revalidate: 21600 }`) and daily snapshot fallbacks.

For GitHub token setup and GitHub-specific configuration, see [docs/GITHUB.md](./GITHUB.md).

---

## 1. Configured Identifiers (`data/stats.ts`)

Platform handles and IDs live in `data/stats.ts`:

- **GitHub:** `Mohitfegade`
- **LeetCode:** `Mohit_fegade`
- **YouTube:**
  - Handle: `@mohitfegadeofficial`
  - Channel ID: `UCJfwbdCkuQmvSDckCjIq-gw`

> **Tip:** You can find or verify a YouTube channel ID in **YouTube Studio > Settings > Channel > Advanced settings**.

---

## 2. Create a YouTube Data API v3 Key

1. Open the **Google Cloud Console** and create a **new project** (or select an existing one).
2. Go to **APIs & Services > Library**, search for **"YouTube Data API v3"**, and click **Enable**.
3. Go to **APIs & Services > Credentials** and click **Create credentials > API key**.
4. Edit the newly created key and under **API restrictions**, select **Restrict key** and choose **YouTube Data API v3**, then save.

---

## 3. Configure `YOUTUBE_API_KEY`

Keep `YOUTUBE_API_KEY` strictly server-side (never prefix with `NEXT_PUBLIC_`).

### Local Development (`.env.local`)

1. Copy `.env.example` to `.env.local` if you haven't already, and set:
   ```env
   YOUTUBE_API_KEY=your_api_key_here
   ```
2. Restart the Next.js dev server (`npm run dev`) so the updated environment file is loaded.
3. `.gitignore` already excludes `.env` and `.env*.local` so local secrets are never committed.

### Vercel (Production & Preview)

1. Open your Vercel dashboard > **Project > Settings > Environment Variables**.
2. Add `YOUTUBE_API_KEY` and enable it for both **Production** and **Preview** environments.
3. Trigger a redeploy so builds pick up the variable.

### GitHub Actions Repo Secret

1. Open your GitHub repository > **Settings > Secrets and variables > Actions**.
2. Add a **New repository secret** named `YOUTUBE_API_KEY` with your YouTube Data API v3 key.
3. This allows the scheduled snapshot workflow to refresh YouTube snapshot data automatically.

---

## 4. Refresh Schedule & Daily Snapshots

- **6-hour ISR refresh:** Server-side platform fetches use `next: { revalidate: 21600 }`, refreshing cached stats automatically every 6 hours without exposing API keys to the client.
- **Daily snapshot workflow:** `.github/workflows/activity-snapshots.yml` runs on a daily schedule (and can be triggered manually via `workflow_dispatch`) to refresh fallback snapshot files so the Activity section continues rendering cleanly if an API key is missing or an upstream API is unreachable.

---

## 5. LeetCode Fallback (`manualStats` in `data/leetcode.ts`)

LeetCode does not offer an official public API key flow and its GraphQL endpoint can occasionally rate-limit or change. If LeetCode GraphQL requests break, populate `manualStats` in `data/leetcode.ts` with your verified counts so the LeetCode tab continues displaying accurate data instead of failing.

---

## 6. Adding a New Platform Tab (e.g., LinkedIn or Instagram)

To add another platform tab to the Activity switcher:

1. Add a new entry in `data/stats.ts` defining the platform identifier and tab metadata.
2. Implement a corresponding `buildXModel` builder (matching the existing platform model builders) to map that platform's stats/fallback data into the shared Activity tab view model.

---

## 7. Tuning Hybrid Flip Timing (`lib/activity/flipTimeline.ts`)

Card/view flip transitions between tabs and stats panels are driven by `lib/activity/flipTimeline.ts`. Adjust the timing constants in `lib/activity/flipTimeline.ts` if you want to speed up, slow down, or tweak the choreography of the hybrid flip animation.
