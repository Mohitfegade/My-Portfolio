import githubConfig from "@/data/github";
import { getGithubData } from "@/lib/github/fetch";
import { slugifyCategory } from "@/lib/github/ringGeometry";
import ActivityRing from "./ActivityRing";
import CategoryList from "./CategoryList";
import GithubEmpty from "./GithubEmpty";
import GithubProfile from "./GithubProfile";
import GithubStats from "./GithubStats";
import WeekdayBars from "./WeekdayBars";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatMonthYear(iso: string): string {
  if (!iso) return "";
  const [y, m] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  if (!y || !Number.isFinite(idx) || idx < 0 || idx > 11) return "";
  return `${MONTH_SHORT[idx]} ${y}`;
}

function formatDayMonthYear(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  const day = Number(d);
  if (
    !y ||
    !Number.isFinite(idx) ||
    idx < 0 ||
    idx > 11 ||
    !Number.isFinite(day)
  ) {
    return iso.slice(0, 10);
  }
  return `${day} ${MONTH_SHORT[idx]} ${y}`;
}

export async function GithubSection() {
  const data = await getGithubData();

  const totalsAllZero =
    data.totals.contributions === 0 &&
    data.totals.commits === 0 &&
    data.totals.pullRequests === 0 &&
    data.totals.issues === 0 &&
    data.totals.publicRepos === 0 &&
    data.totals.stars === 0 &&
    data.dayCategories.length === 0;

  if (data.isSnapshot && totalsAllZero) {
    return (
      <section
        id="github"
        aria-labelledby="github-heading"
        className="relative min-h-[540px] w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-28 pb-24 text-[var(--ink)]"
      >
        <GithubEmpty username={data.username} profileUrl={data.profileUrl} />
      </section>
    );
  }

  const currentYear = Number(data.fetchedAt.slice(0, 4)) || new Date().getUTCFullYear();
  const firstYear = data.joinedYear > 0 ? data.joinedYear : currentYear;
  const hasBadges = (githubConfig.badges ?? []).length > 0;
  const categoryHoverCss = data.categoryTotals
    .map((cat) => {
      const slug = slugifyCategory(cat.name);
      if (!slug) return "";
      return `
        #github-card:has([data-cat-hover="${slug}"]:hover) .ring-tick:not([data-category="${slug}"]) { opacity: 0.16 !important; }
        #github-card:has([data-cat-hover="${slug}"]:hover) .ring-tick[data-category="${slug}"] { opacity: 1 !important; stroke-width: 3px; }
      `;
    })
    .join("\n");

  const joinedMonthYear = formatMonthYear(data.joinedAt);
  const fetchedDateLabel = formatDayMonthYear(data.fetchedAt);

  return (
    <section
      id="github"
      aria-labelledby="github-heading"
      className="relative min-h-[700px] w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-28 pb-24 text-[var(--ink)]"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2
            id="github-heading"
            className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.95] tracking-tight text-[#14110F]"
          >
            Code, in the open<span className="text-[#FF6A13]">.</span>
          </h2>

          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#14110F]/70">
            {data.totals.publicRepos} REPOS · {firstYear} → {currentYear}
            {hasBadges ? " · TAP A BADGE TO OPEN IT" : ""}
          </p>
        </div>

        <div
          id="github-card"
          style={{
            background: "linear-gradient(180deg, #FFFDF8 0%, #F5F1EA 100%)",
          }}
          className="rounded-[28px] border-[1.5px] border-[#14110F] p-6 sm:p-8"
        >
          {categoryHoverCss ? <style>{categoryHoverCss}</style> : null}

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[3fr_4fr_3fr]">
            <div>
              <GithubProfile
                username={data.username}
                avatarUrl={data.avatarUrl}
                profileUrl={data.profileUrl}
                joinedAt={data.joinedAt}
                badges={githubConfig.badges}
              />
            </div>

            <div className="flex justify-center">
              <ActivityRing
                dayCategories={data.dayCategories}
                activeDays={data.activeDays}
                monthsActive={data.monthsActive}
                referenceIso={data.fetchedAt}
              />
            </div>

            <div>
              <CategoryList
                categories={data.categoryTotals}
                range={data.range}
              />
              <WeekdayBars weekdayTotals={data.weekdayTotals} />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="my-8 h-px w-full bg-[#14110F]/12"
          />

          <GithubStats
            totals={data.totals}
            joinedMonthYear={joinedMonthYear}
            fetchedDateLabel={fetchedDateLabel}
            includePrivate={githubConfig.INCLUDE_PRIVATE}
          />
        </div>
      </div>
    </section>
  );
}

export default GithubSection;
