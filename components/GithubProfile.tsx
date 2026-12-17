import Image from "next/image";
import type { GithubBadgeConfig } from "@/data/github";
import BadgeRow from "./BadgeRow";

export interface GithubProfileProps {
  username: string;
  avatarUrl: string;
  profileUrl?: string;
  joinedAt?: string;
  badges: readonly GithubBadgeConfig[];
}

export function GithubProfile({
  username,
  avatarUrl,
  badges,
}: GithubProfileProps) {
  const initial = username.slice(0, 1).toUpperCase() || "M";

  return (
    <div className="flex w-full flex-col items-center justify-center">
      {avatarUrl ? (
        <Image
          src={avatarUrl}
          alt={`${username}'s GitHub avatar`}
          width={136}
          height={136}
          unoptimized
          loading="lazy"
          className="h-24 w-24 rounded-full border border-[#14110F]/15 bg-[#FAF7F2] object-cover shadow-[0_6px_14px_rgba(20,17,15,0.10)] md:h-[clamp(112px,9vw,136px)] md:w-[clamp(112px,9vw,136px)]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-24 w-24 items-center justify-center rounded-full border border-[#14110F]/15 bg-[#E9E3DA] font-display text-4xl text-[#14110F] shadow-[0_6px_14px_rgba(20,17,15,0.10)] md:h-[clamp(112px,9vw,136px)] md:w-[clamp(112px,9vw,136px)] md:text-5xl"
        >
          {initial}
        </div>
      )}

      <BadgeRow badges={badges} />
    </div>
  );
}

export default GithubProfile;
