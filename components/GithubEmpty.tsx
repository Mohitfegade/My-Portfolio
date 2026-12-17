import { ArrowUpRight } from "lucide-react";
import { isDevMode } from "@/lib/todo";
import ActivityRing from "./ActivityRing";

export interface GithubEmptyProps {
  username: string;
  profileUrl: string;
}

export function GithubEmpty({ username, profileUrl }: GithubEmptyProps) {
  const devMode = isDevMode();

  return (
    <div className="mx-auto w-full max-w-[1344px] overflow-x-clip px-4 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <h2
          id="github-heading"
          className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.95] tracking-tight text-[#14110F]"
        >
          Code, in the open<span className="text-[#FF6A13]">.</span>
        </h2>

        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs uppercase tracking-[0.12em] text-[#14110F]/70 transition-colors hover:text-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          @{username}
        </a>
      </div>

      <div
        style={{
          background: "linear-gradient(180deg, #FFFDF8 0%, #F5F1EA 100%)",
        }}
        className="flex flex-col items-center justify-between gap-8 rounded-[28px] border-[1.5px] border-[#14110F] p-5 text-center sm:p-6 md:flex-row md:text-left lg:min-h-[536px] lg:px-[36px] lg:py-[28px]"
      >
        <div className="w-full max-w-[300px] shrink-0 lg:w-[330px] lg:max-w-[330px]">
          <ActivityRing
            ring={{
              ticks: [],
              centerValue: 0,
              centerLabel: "days of work",
              centerSublabel: "in 0 of 12 months",
              size: 360,
            }}
          />
        </div>

        <div className="flex min-w-0 max-w-md flex-col items-center gap-4 md:items-start">
          {devMode ? (
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#14110F]/70">
              Live stats appear here once GITHUB_TOKEN is set.
            </p>
          ) : null}

          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#FF6A13] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#14110F] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            <span>View my GitHub</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}

export default GithubEmpty;
