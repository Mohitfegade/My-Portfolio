import { ArrowUpRight } from "lucide-react";
import { RubberStamp } from "@/components/book/art";
import { ShippedRoadmapButton } from "@/components/story/RoadmapClient";
import { isRoadmapItemShipped, type RoadmapItem } from "@/data/roadmap";
import { c } from "@/lib/story/stageUnits";
import type { Spread } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

function sanitizeYoutubeChannelUrl(raw?: string): string | null {
  if (!raw || isTodo(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

const KIND_LABELS: Record<RoadmapItem["kind"], string> = {
  plan: "PLAN",
  vlog: "VLOG",
  book: "BOOK",
};

function BookshelfRow() {
  const spines = [14, 18, 12, 20, 15, 13, 17, 14];
  return (
    <div aria-hidden="true" className="flex items-end gap-[4px] border-b-2 border-[#14110F] pb-[4px]">
      {spines.map((h, i) => (
        <span
          key={i}
          className="inline-block rounded-t-[2px] border border-[#14110F] bg-[#FFFDF8]/75"
          style={{
            width: c(0.18),
            height: c((h * 1.8) / 62),
          }}
        />
      ))}
      <span
        className="ml-auto font-mono uppercase text-[#14110F]/75"
        style={{ fontSize: c(0.13), letterSpacing: "0.14em" }}
      >
        QUEUE SHELF
      </span>
    </div>
  );
}

function ComingUpRoadmapCard({ item }: { item: RoadmapItem }) {
  return (
    <div className="relative flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#BDB3A5] bg-[#FAF7F2]/90 px-3 py-2 text-left">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-medium text-[#14110F]/75">
            {item.dateLabel}
          </span>
          <span className="rounded-full border border-[#14110F]/20 bg-[#F4CA3A]/35 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#14110F]">
            {KIND_LABELS[item.kind]}
          </span>
        </div>
        <p className="mt-0.5 font-sans text-xs font-semibold leading-snug text-[#14110F]">
          {item.title}
        </p>
      </div>
      <div className="shrink-0">
        <RubberStamp
          text="COMING UP"
          variant="dashed"
          color="#14110F"
          id={item.id}
          className="h-auto w-20"
        />
      </div>
    </div>
  );
}

/**
 * Chapter 05 ("SHIP IN 2027.") matching Reference 5 (yellow spread + ribbon band).
 * The overlapping 2027 round edge sticker lives in OrnamentLayer.
 */
export function buildRoadmapSpread(
  items: readonly RoadmapItem[],
  youtubeChannelUrl?: string,
): Spread | null {
  if (items.length === 0) {
    return null;
  }

  const safeChannelUrl = sanitizeYoutubeChannelUrl(youtubeChannelUrl);
  const shippedCount = items.filter((item) => isRoadmapItemShipped(item)).length;
  const comingUpCount = items.length - shippedCount;
  const heroCount = comingUpCount > 0 ? comingUpCount : items.length;
  const featured = items[0];
  const rest = items.slice(1);

  return {
    id: "roadmap",
    hash: "#roadmap",
    tabLabel: "2027",
    tabColor: "#F4CA3A",
    left: {
      id: "roadmap-left",
      theme: "yellow",
      node: (
        <div
          className="flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.18) }}
        >
          <div className="flex items-center justify-between border-b border-[#14110F]/20 pb-[4%]">
            <p
              className="font-mono font-semibold uppercase text-[#14110F]/80"
              style={{ fontSize: c(0.145), letterSpacing: "0.18em" }}
            >
              No 05 · ROADMAP
            </p>
            <span
              className="rounded-full border border-[#14110F]/25 bg-[#14110F]/8 px-2 py-0.5 font-mono font-semibold uppercase"
              style={{ fontSize: c(0.145), letterSpacing: "0.14em" }}
            >
              SHIP IN 2027
            </span>
          </div>

          <div className="my-auto">
            <p
              className="font-display tabular-nums text-[#14110F]"
              style={{ fontSize: c(1.65), lineHeight: 0.84 }}
            >
              {heroCount}
            </p>
            <p
              className="font-serif italic text-[#14110F]"
              style={{ marginTop: c(0.16), fontSize: c(0.28), lineHeight: 1.25 }}
            >
              {comingUpCount > 0
                ? "planned videos queued to ship — one a month."
                : "2027 milestones shipped on schedule."}
            </p>
          </div>

          <div className="space-y-3">
            <BookshelfRow />
            {safeChannelUrl ? (
              <a
                href={safeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#14110F] font-mono font-bold uppercase text-[#FFFDF8] transition-colors hover:bg-[#FFFDF8] hover:text-[#14110F]"
                style={{
                  padding: `${c(0.1)} ${c(0.2)}`,
                  fontSize: c(0.145),
                  letterSpacing: "0.14em",
                }}
              >
                <span>YouTube Channel</span>
                <ArrowUpRight style={{ width: c(0.18), height: c(0.18) }} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
      ),
    },
    right: {
      id: "roadmap-right",
      theme: "paper",
      node: (
        <div
          className="relative flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.15) }}
        >
          <div
            className="relative -mx-[4%] border-y border-[#14110F]/20 bg-[#F4CA3A]"
            style={{ padding: `${c(0.18)} ${c(0.24)}` }}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span
                className="font-mono font-bold uppercase text-[#14110F]"
                style={{ fontSize: c(0.135), letterSpacing: "0.16em" }}
              >
                NEXT ON THE RIBBON
              </span>
              <span
                className="font-mono uppercase text-[#14110F]/75"
                style={{ fontSize: c(0.135) }}
              >
                {featured.dateLabel}
              </span>
            </div>

            <div className="rounded-lg border-2 border-dashed border-[#14110F] bg-[#FFFDF8] p-2.5 shadow-sm">
              {isRoadmapItemShipped(featured) && featured.videoId ? (
                <ShippedRoadmapButton
                  item={featured}
                  videoId={featured.videoId.trim()}
                />
              ) : (
                <p className="font-sans text-xs font-bold leading-snug text-[#14110F]">
                  {featured.title}
                </p>
              )}
            </div>
          </div>

          <ol
            aria-label="2027 video roadmap timeline"
            className="flex flex-1 flex-col justify-center gap-2"
          >
            {rest.map((item) => {
              const shipped = isRoadmapItemShipped(item);
              const cleanVideoId = item.videoId?.trim();
              return (
                <li key={item.id}>
                  {shipped && cleanVideoId ? (
                    <ShippedRoadmapButton item={item} videoId={cleanVideoId} />
                  ) : (
                    <ComingUpRoadmapCard item={item} />
                  )}
                </li>
              );
            })}
          </ol>

          <p
            className="font-mono uppercase text-[#14110F]/60"
            style={{ fontSize: c(0.135), letterSpacing: "0.12em" }}
          >
            One video a month · Tracked in public
          </p>
        </div>
      ),
    },
  };
}

export default buildRoadmapSpread;
