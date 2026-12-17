import { buildGithubModel } from "@/lib/github/buildGithubModel";
import { getGithubData } from "@/lib/github/fetch";
import PanelFrame from "./activity/PanelFrame";
import GithubEmpty from "./GithubEmpty";

/**
 * @deprecated Use the multi-platform `ActivitySection` wrapper once wired into the page.
 * Kept as a clean server wrapper delegating to `buildGithubModel` + `PanelFrame`.
 */
export async function GithubSection() {
  const data = await getGithubData();
  const model = buildGithubModel(data);

  if (model.status === "empty") {
    return (
      <section
        id="github"
        aria-labelledby="github-heading"
        className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-[48px] md:pt-[72px] pb-[48px] md:pb-[56px] text-[var(--ink)]"
      >
        <GithubEmpty username={data.username} profileUrl={data.profileUrl} />
      </section>
    );
  }

  const currentYear =
    Number(data.fetchedAt.slice(0, 4)) || new Date().getUTCFullYear();
  const firstYear = data.joinedYear > 0 ? data.joinedYear : currentYear;

  return (
    <section
      id="github"
      aria-labelledby="github-heading"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-[48px] md:pt-[72px] pb-[48px] md:pb-[56px] text-[var(--ink)]"
    >
      <div className="mx-auto w-full max-w-[1344px] px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="github-heading"
            className="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[0.95] tracking-tight text-[#14110F]"
          >
            Code, in the open<span className="text-[#FF6A13]">.</span>
          </h2>

          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#14110F]/70">
            {data.totals.publicRepos} PUBLIC REPOS · {firstYear} → {currentYear}{" "}
            · HOVER THE RING
          </p>
        </div>

        <PanelFrame
          current={model}
          incoming={null}
          runId={0}
          isFlipping={false}
          inView={true}
          reducedMotion={false}
        />
      </div>
    </section>
  );
}

export default GithubSection;
