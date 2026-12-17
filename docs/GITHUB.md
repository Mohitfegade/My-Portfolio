# GitHub Section (`#github`)

Section `06 / GITHUB` (`components/GithubSection.tsx`) fetches public GitHub contribution calendars (up to 3 concentric years), per-repo commit activity for category tagging, and repository stats server-side via GraphQL, cached with 6-hour Incremental Static Regeneration (`revalidate: 21600`).

---

## 1. Create a GitHub Token

1. Sign in to GitHub and open **Settings → Developer settings → Personal access tokens**.
2. Choose either:
   - **Fine-grained token (recommended for public activity only):** Read-only access to public repositories and user profile data.
   - **Classic token (required if enabling `INCLUDE_PRIVATE: true`):** Enable the **`read:user`** scope so `restrictedContributionsCount` is included cleanly.

---

## 2. Configure Local Development (`.env.local`)

1. Open `.env.local` in the project root and paste your token into `GITHUB_TOKEN=`:
   ```env
   GITHUB_TOKEN=your_token_here
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
2. After you paste the token, **restart the dev server** (stop it and run `npm run dev` again) because Next.js reads env files only at startup.
3. `.env*.local` and `.env` stay excluded via `.gitignore` and are never exposed to client bundles.

---

## 3. Add `GITHUB_TOKEN` to Vercel

1. Open your Vercel dashboard → **Project → Settings → Environment Variables**.
2. Add `GITHUB_TOKEN` (server-side only — never prefix with `NEXT_PUBLIC_`) for **Production** and **Preview**.
3. Redeploy so the production build receives the environment variable.

---

## 4. Customize Categories, Badges & Private Counts (`data/github.ts`)

```ts
export const githubConfig: GithubConfig = {
  username: "Mohitfegade",
  INCLUDE_PRIVATE: false,
  pinnedRepos: [],
  categories: [
    // { name: "Web Apps", subtitle: "Next.js & React", color: "#FF6A13", repos: ["GrabIt"] }
  ],
  badges: [
    // Place images under public/github/badges/ and reference "/github/badges/badge.png"
  ],
};
```

- **`INCLUDE_PRIVATE`:** Keep `false` for public activity only. Set `true` to add `restrictedContributionsCount` to the total contributions counter (no private repo names or details are ever shown).
- **`categories`:** Map groups of repositories to a label, subtitle, and hex color. When empty (or set to `"TODO"`), categories automatically derive from your top GitHub repository languages using GitHub's language colors, with `"Issues & reviews"` covering non-commit activity days.
- **`badges`:** Place achievement images in `public/github/badges/`. When `badges` is empty, the entire badge row and achievement caption stay hidden.

---

## 5. Refresh Schedule & Snapshot Fallback

- **Automatic 6-hour refresh:** `lib/github/fetch.ts` uses Next.js ISR (`next: { revalidate: 21600 }`), refreshing server data automatically every 6 hours with zero client-side token exposure.
- **Force a refresh:** Redeploy the site or purge/revalidate the ISR cache in Vercel.
- **Offline / Missing-token Fallback:** If `GITHUB_TOKEN` is missing, set to `PASTE_YOUR_TOKEN_HERE`, or a request fails, `getGithubData()` returns `data/github-snapshot.json` cleanly (`isSnapshot: true`). A daily GitHub Action (`.github/workflows/github-snapshot.yml`) runs `scripts/update-github-snapshot.mjs` to refresh `data/github-snapshot.json` when changes occur.

See also: [Activity & Stats Section](./ACTIVITY.md) for multi-platform Activity configuration (`GitHub`, `LeetCode`, `YouTube`), `YOUTUBE_API_KEY`, and snapshot workflows.
