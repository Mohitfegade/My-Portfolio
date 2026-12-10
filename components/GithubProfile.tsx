import Image from "next/image";
import type { GithubBadgeConfig } from "@/data/github";
import BadgeRow from "./BadgeRow";

export interface GithubProfileProps {
  username: string;
  avatarUrl: string;
  profileUrl: string;
  joinedAt: string;
  badges: readonly GithubBadgeConfig[];
}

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

function formatSinceMonthYear(isoDate: string): string {
  if (!isoDate) return "";
  const [y, m] = isoDate.slice(0, 10).split("-");
  const idx = Number(m) - 1;
  if (!y || !Number.isFinite(idx) || idx < 0 || idx > 11) return y || "";
  return `${MONTH_SHORT[idx]} ${y}`;
}

export function GithubProfile({
  username,
  avatarUrl,
  profileUrl,
  joinedAt,
  badges,
}: GithubProfileProps) {
  const joinedLabel = formatSinceMonthYear(joinedAt);
  const initial = username.slice(0, 1).toUpperCase() || "M";

  return (
    <div className="flex flex-col items-center md:flex-row md:items-center md:justify-between md:gap-8 lg:flex-col lg:items-center lg:gap-0">
      <div className="flex flex-col items-center">
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-3 rounded-xl px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-6 w-6 shrink-0 fill-[#14110F] transition-colors group-hover:fill-[#FF6A13]"
          >
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.69 1.25 3.35.95.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.96 10.96 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.09 0 4.42-2.69 5.4-5.25 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
          </svg>
          <span className="flex flex-col text-left">
            <span className="font-sans text-base font-bold leading-tight text-[#14110F] group-hover:text-[#FF6A13]">
              @{username}
            </span>
            {joinedLabel ? (
              <span className="font-sans text-xs text-[#14110F]/65">
                on GitHub since {joinedLabel}
              </span>
            ) : null}
          </span>
        </a>

        <div className="relative mt-6 flex flex-col items-center">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={`${username}'s GitHub avatar`}
              width={220}
              height={220}
              unoptimized
              loading="lazy"
              className="relative z-10 h-[200px] w-[200px] rounded-full border border-[#14110F]/15 bg-[#FAF7F2] object-cover sm:h-[220px] sm:w-[220px]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="relative z-10 flex h-[200px] w-[200px] items-center justify-center rounded-full border border-[#14110F]/15 bg-[#E9E3DA] font-display text-6xl text-[#14110F] sm:h-[220px] sm:w-[220px]"
            >
              {initial}
            </div>
          )}

          {/* Soft colored ground shadow under circular avatar */}
          <div
            aria-hidden="true"
            className="mt-2 h-5 w-36 rounded-full bg-[#FF6A13]/18 blur-md"
          />
        </div>
      </div>

      <BadgeRow badges={badges} />
    </div>
  );
}

export default GithubProfile;
