"use client";

import { useState } from "react";
import Image from "next/image";
import type { YoutubeData } from "@/lib/youtube/types";

export type YoutubeUploadItem = YoutubeData["uploads"][number];

export interface YoutubeRowProps {
  upload: YoutubeUploadItem;
  referenceIso?: string;
}

const COMPACT_FORMATTER = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function formatCompactViews(count: number): string {
  if (!Number.isFinite(count) || count < 0) return "0";
  return COMPACT_FORMATTER.format(count);
}

function formatRelativeDate(iso: string, referenceIso?: string): string {
  if (!iso) return "";
  const pubMs = Date.parse(iso);
  if (Number.isNaN(pubMs)) return "";

  const refCandidate = referenceIso ? Date.parse(referenceIso) : NaN;
  const refMs =
    !Number.isNaN(refCandidate) && refCandidate >= pubMs
      ? refCandidate
      : Date.now();

  const diffDays = Math.max(0, Math.floor((refMs - pubMs) / 86_400_000));
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "1d ago";
  if (diffDays < 14) return `${diffDays}d ago`;
  if (diffDays < 60) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

/**
 * Renders a single YouTube upload row fitting within the 56px panel row slot.
 */
export function YoutubeRow({ upload, referenceIso }: YoutubeRowProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const compactViews = formatCompactViews(upload.views);
  const relativeDate = formatRelativeDate(upload.publishedAt, referenceIso);
  const viewsLabel = upload.views === 1 ? "view" : "views";
  const showImage = Boolean(upload.thumbUrl) && !imgFailed;

  return (
    <a
      href={upload.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-[56px] items-center gap-2.5 rounded-lg px-1 transition-colors hover:bg-[#14110F]/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
    >
      <div className="h-[36px] w-[64px] shrink-0 overflow-hidden rounded-[6px] border border-[#14110F]/15 bg-[#E9E3DA]">
        {showImage ? (
          <Image
            src={upload.thumbUrl}
            alt=""
            width={64}
            height={36}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-sans text-[12px] font-bold leading-[1.2] text-[#14110F] transition-colors group-hover:text-[#FF6A13]">
          {upload.title}
        </p>
        <p className="mt-0.5 truncate font-mono text-[10px] leading-tight text-[#14110F]/65">
          {compactViews} {viewsLabel}
          {relativeDate ? ` · ${relativeDate}` : ""}
        </p>
      </div>
    </a>
  );
}

export default YoutubeRow;
