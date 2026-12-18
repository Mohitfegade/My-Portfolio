"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Film, Play, X } from "lucide-react";
import { buildMrzLines } from "@/components/book/art/MrzStrip";
import { cleanEditorialCopy } from "@/components/story/AboutClient";
import { openStoryLightbox } from "@/components/story/Lightbox";
import { getPeoplesPickId, PeoplesPickBadge } from "@/components/story/PeoplesPick";
import { StampButton } from "@/components/story/StampButton";
import { StampChapterProvider, useChapterStamps } from "@/components/story/useStamps";
import { VideoCard } from "@/components/story/VideoCard";
import type { StoryYoutubeChannelStats } from "@/lib/story/youtubeFeed";
import { c } from "@/lib/story/stageUnits";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

function formatCompactCount(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return val.toLocaleString("en-US");
}

function formatVideoDateShort(raw?: string): string {
  if (!raw || isTodo(raw)) return "";
  const parsed = Date.parse(raw);
  if (Number.isNaN(parsed)) return raw;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

/**
 * Interactive Left Page for the YouTube chapter matching the uploaded coral blueprint:
 * - Top pill `■ 02 YOUTUBE / CHANNEL`
 * - Tactile cream Play button card (clicks into newest video lightbox) beside giant published video count
 * - "videos published." serif tagline
 * - Translucent card with channel handle, interactive stat pills (real YouTube Data API v3 stats), tagline & MRZ line
 */
export function YoutubeLeftBlueprint({
  handle,
  channelUrl,
  channel,
  items,
}: {
  handle: string;
  channelUrl: string;
  channel?: StoryYoutubeChannelStats;
  items: StoryItem[];
}) {
  const [activePill, setActivePill] = useState<string | null>(null);
  const newestItem = items[0] ?? null;
  const heroVideoCount = channel?.videos ?? (items.length > 0 ? items.length : null);
  const cleanHandle = handle.replace(/^@/, "").toUpperCase();

  const [mrzLine] = buildMrzLines({
    fullName: "Mohit Fegade",
    issuerCode: "MF",
    nationality: "YT",
    docNumber: "CREATOR",
    roleCode: "VIDEO",
    length: 42,
  });

  const statPills: Array<{
    id: string;
    label: string;
    value: string;
    detail: string;
    bg: string;
    fg: string;
  }> = [];

  if (channel?.subscribers !== null && channel?.subscribers !== undefined) {
    statPills.push({
      id: "subs",
      label: "SUBSCRIBERS:",
      value: formatCompactCount(channel.subscribers),
      detail: `${channel.subscribers.toLocaleString("en-US")} public subscribers`,
      bg: "#FFFDF8",
      fg: "#14110F",
    });
  }

  if (channel?.views !== null && channel?.views !== undefined) {
    statPills.push({
      id: "views",
      label: "TOTAL VIEWS:",
      value: formatCompactCount(channel.views),
      detail: `${channel.views.toLocaleString("en-US")} total channel views`,
      bg: "#181C24",
      fg: "#FFFDF8",
    });
  }

  const uploadsCount =
    channel?.uploadsIn12Months ?? (items.length > 0 ? items.length : 0);
  if (uploadsCount > 0) {
    statPills.push({
      id: "uploads12m",
      label: "12M UPLOADS:",
      value: `${uploadsCount} VIDEOS`,
      detail: `${uploadsCount} uploads published over the past 12 months`,
      bg: "#F59E2D",
      fg: "#14110F",
    });
  }

  const activePillMeta = statPills.find((p) => p.id === activePill) ?? null;

  return (
    <div
      className="relative flex h-full flex-col justify-between text-[#14110F]"
      style={{ gap: c(0.1) }}
    >
      {/* Top badge */}
      <div className="flex items-center" style={{ gap: c(0.12) }}>
        <span
          className="inline-flex items-center gap-1.5 rounded-full bg-[#14110F] font-mono font-bold uppercase text-[#FFFDF8]"
          style={{
            padding: `${c(0.04)} ${c(0.11)}`,
            fontSize: c(0.12),
            letterSpacing: "0.08em",
          }}
        >
          <span
            aria-hidden="true"
            className="inline-block rounded-xs bg-[#FFFDF8]"
            style={{ width: c(0.09), height: c(0.09) }}
          />
          02
        </span>
        <span
          className="font-mono font-medium uppercase text-[#14110F]/80"
          style={{ fontSize: c(0.135), letterSpacing: "0.16em" }}
        >
          YOUTUBE / CHANNEL
        </span>
      </div>

      {/* Hero Play Icon Card + Giant Published Video Count + "videos published." */}
      <div className="my-auto flex flex-col">
        <div className="flex items-center justify-between" style={{ gap: c(0.24) }}>
          {/* Tactile Cream Retro Play Button Card */}
          <button
            type="button"
            data-no-flip="true"
            aria-label={
              newestItem
                ? `Play latest video: ${newestItem.title}`
                : "Open YouTube channel"
            }
            onClick={(e) => {
              if (newestItem) {
                openStoryLightbox(newestItem, e.currentTarget);
              } else {
                window.open(channelUrl, "_blank", "noopener,noreferrer");
              }
            }}
            className="group relative flex shrink-0 cursor-pointer items-center justify-center transition-transform duration-200 hover:-translate-y-1 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14110F]"
            style={{
              width: c(2.68),
              height: c(1.92),
              borderRadius: c(0.32),
              backgroundColor: "#FFF6E3",
              border: "2px solid #14110F",
              boxShadow: `${c(0.07)} ${c(0.1)} 0 #14110F`,
            }}
          >
            {/* Inner halftone vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-[16px] opacity-25"
              style={{
                background:
                  "radial-gradient(circle at 75% 78%, rgba(237,92,78,0.45), transparent 65%)",
              }}
            />
            <Play
              className="relative z-[1] fill-[#ED5C4E] text-[#14110F] transition-transform duration-200 group-hover:scale-110"
              style={{ width: c(0.68), height: c(0.68) }}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          {/* Giant Published Videos Number */}
          {heroVideoCount !== null ? (
            <div className="flex flex-1 items-center justify-center">
              <span
                className="font-display tabular-nums text-[#14110F]"
                style={{
                  fontSize: heroVideoCount >= 100 ? c(2.05) : c(2.38),
                  lineHeight: 0.8,
                  letterSpacing: "-0.02em",
                  transform: "scaleY(1.06)",
                }}
              >
                {heroVideoCount}
              </span>
            </div>
          ) : null}
        </div>

        <p
          data-yt-published-label="true"
          className="inline-block whitespace-nowrap font-serif text-[#14110F]"
          style={{
            marginTop: c(0.18),
            fontSize: c(0.86),
            lineHeight: 0.94,
            letterSpacing: "0.01em",
            transform: "scaleX(1.16)",
            transformOrigin: "left center",
          }}
        >
          videos published.
        </p>
      </div>

      {/* Bottom Channel Stats Box */}
      <div
        className="rounded-2xl border-[1.5px] border-[#14110F]/22 bg-[#FFFDF8]/18 shadow-[0_2px_6px_rgba(20,17,15,0.08)]"
        style={{ padding: `${c(0.18)} ${c(0.2)}` }}
      >
        <div className="flex items-center" style={{ gap: c(0.14) }}>
          <span
            className="flex shrink-0 items-center justify-center rounded-xl bg-[#181C24] text-[#FFFDF8]"
            style={{ width: c(0.56), height: c(0.42) }}
          >
            <Play
              className="fill-[#FFFDF8]"
              style={{ width: c(0.2), height: c(0.2) }}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <p
              className="font-mono uppercase text-[#14110F]/75"
              style={{ fontSize: c(0.12), letterSpacing: "0.1em" }}
            >
              CHANNEL:
            </p>
            <p
              className="truncate font-display uppercase text-[#14110F]"
              style={{ fontSize: c(0.32), lineHeight: 0.95 }}
            >
              {cleanHandle}
            </p>
          </div>
        </div>

        {statPills.length > 0 ? (
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${statPills.length}, minmax(0, 1fr))`,
              gap: c(0.1),
              marginTop: c(0.16),
            }}
          >
            {statPills.map((pill) => {
              const selected = activePill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  data-no-flip="true"
                  aria-pressed={selected}
                  onClick={() =>
                    setActivePill((prev) => (prev === pill.id ? null : pill.id))
                  }
                  style={{
                    backgroundColor: pill.bg,
                    color: pill.fg,
                    padding: `${c(0.08)} ${c(0.12)}`,
                    boxShadow: selected
                      ? "0 0 0 2px #14110F"
                      : "0 2px 6px rgba(20,17,15,0.12)",
                  }}
                  className="cursor-pointer rounded-full text-center transition-transform duration-150 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
                >
                  <span
                    className="block font-mono uppercase opacity-75"
                    style={{ fontSize: c(0.1), letterSpacing: "0.06em" }}
                  >
                    {pill.label}
                  </span>
                  <span
                    className="block font-display tabular-nums"
                    style={{ fontSize: c(0.24), lineHeight: 1.02 }}
                  >
                    {pill.value}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {activePillMeta ? (
          <p
            className="mt-1.5 text-center font-mono text-[#14110F]"
            style={{ fontSize: c(0.11) }}
          >
            {activePillMeta.detail}
          </p>
        ) : null}

        <div
          className="border-t border-[#14110F]/18 text-center font-mono font-semibold uppercase text-[#14110F]/82"
          style={{
            marginTop: c(0.15),
            paddingTop: c(0.11),
            fontSize: c(0.12),
            letterSpacing: "0.1em",
          }}
        >
          CREATOR · DEVLOGS · BUILDING IN PUBLIC · STUDENT
        </div>
      </div>

      {/* Bottom single-line MRZ passport strip */}
      <p
        aria-hidden="true"
        className="truncate text-center font-mono uppercase text-[#14110F]/72"
        style={{ fontSize: c(0.125), letterSpacing: "0.12em" }}
      >
        {mrzLine}
      </p>
    </div>
  );
}

const CONTENT_PILLARS = [
  { id: "code", label: "CODE & BUILD", note: "Full-stack builds, Next.js experiments & side-projects." },
  { id: "devlogs", label: "COLLEGE DEVLOGS", note: "Monthly checkpoints balancing B.Tech CSE & shipping." },
  { id: "hackathons", label: "HACKATHONS", note: "Sprint builds, pitches & late-night team launches." },
] as const;

function StampUploadCard({
  item,
  index,
  isPeoplesPick,
}: {
  item: StoryItem;
  index: number;
  isPeoplesPick: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const dateLabel = formatVideoDateShort(item.dateISO);
  const numPrefix = String(index + 1).padStart(2, "0");

  return (
    <article
      role="button"
      tabIndex={0}
      data-no-flip="true"
      data-cursor="view"
      onClick={(e) => openStoryLightbox(item, e.currentTarget)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openStoryLightbox(item, e.currentTarget);
        }
      }}
      aria-label={`Watch ${item.title}`}
      className="group relative flex cursor-pointer flex-col justify-between text-[#14110F] shadow-[0_2px_6px_rgba(20,17,15,0.14)] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
      style={{
        padding: c(0.11),
        borderRadius: c(0.03),
        backgroundColor: "#FFFDF8",
        backgroundImage:
          "radial-gradient(circle at 5px 0, #ed5c4e 2.4px, transparent 2.6px), radial-gradient(circle at 5px 100%, #ed5c4e 2.4px, transparent 2.6px)",
        backgroundSize: "10px 100%",
        backgroundRepeat: "repeat-x",
        border: "1px dashed rgba(20, 17, 15, 0.22)",
      }}
    >
      {/* Perforated postage corner teeth accents */}
      {isPeoplesPick ? (
        <div className="pointer-events-none absolute -top-3 -right-3 z-20">
          <PeoplesPickBadge />
        </div>
      ) : null}

      <div>
        {/* Thumbnail */}
        <div
          className="relative aspect-video w-full overflow-hidden"
          style={{ borderRadius: c(0.03), backgroundColor: "#181C24" }}
        >
          {item.coverSrc && !isTodo(item.coverSrc) && !imgFailed ? (
            <Image
              src={item.coverSrc}
              alt={item.title}
              fill
              sizes="(min-width: 1024px) 180px, 34vw"
              loading="eager"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#231E1B] text-[#FFFDF8]/75">
              <Play style={{ width: c(0.32), height: c(0.32) }} aria-hidden="true" />
            </div>
          )}

          {/* Centered round Play button overlay */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#14110F]/75 text-[#FFFDF8] ring-1 ring-white/50 transition-transform duration-200 group-hover:scale-110 group-hover:bg-[#EA5242]"
            style={{ width: c(0.38), height: c(0.38) }}
          >
            <Play
              className="translate-x-[1px] fill-current"
              style={{ width: c(0.16), height: c(0.16) }}
            />
          </span>

          {item.durationLabel ? (
            <span
              className="absolute right-1 bottom-1 rounded bg-[#14110F]/85 px-1 font-mono font-semibold tabular-nums text-[#FFFDF8]"
              style={{ fontSize: c(0.095), lineHeight: 1.35 }}
            >
              {item.durationLabel}
            </span>
          ) : null}
        </div>

        {/* Stamp Card Title */}
        <h4
          className="mt-1.5 line-clamp-2 font-sans font-bold uppercase text-[#14110F] group-hover:text-[#D0372A]"
          style={{ fontSize: c(0.125), lineHeight: 1.18 }}
        >
          {numPrefix} / {item.title}
        </h4>
      </div>

      {/* Bottom date + compact StampButton */}
      <div
        className="mt-1 flex items-center justify-between gap-1 pt-0.5"
        style={{ minHeight: c(0.28) }}
      >
        <span
          className="min-w-0 truncate font-mono text-[#14110F]/62"
          style={{ fontSize: c(0.09) }}
        >
          {dateLabel || "YouTube"}
        </span>
        <div className="shrink-0 scale-[0.84] origin-right">
          <StampButton itemId={item.id} title={item.title} />
        </div>
      </div>
    </article>
  );
}

function StampGridTopThree({ items }: { items: StoryItem[] }) {
  const { stamps, enabled } = useChapterStamps();
  const topThree = items.slice(0, 3);
  const pickId = enabled
    ? getPeoplesPickId(
        stamps,
        items.slice(0, 6).map((item) => item.id),
      )
    : null;

  return (
    <div className="grid grid-cols-3" style={{ gap: c(0.12) }}>
      {topThree.map((item, idx) => (
        <StampUploadCard
          key={item.id}
          item={item}
          index={idx}
          isPeoplesPick={pickId === item.id}
        />
      ))}
    </div>
  );
}

function YoutubeRackDrawerGrid({ items }: { items: StoryItem[] }) {
  const { stamps, enabled } = useChapterStamps();
  const visible = items.slice(0, 6);
  const pickId = enabled
    ? getPeoplesPickId(
        stamps,
        visible.map((item) => item.id),
      )
    : null;

  return (
    <div className="grid flex-1 grid-cols-2 gap-2">
      {visible.map((item) => (
        <VideoCard
          key={item.id}
          item={item}
          isPeoplesPick={pickId === item.id}
        />
      ))}
    </div>
  );
}

/**
 * Interactive YouTube Right Page matching the uploaded blueprint:
 * - Bold `YOUTUBE / CREATOR HUB` + subline
 * - 3 perforated stamp video cards (click to watch in Lightbox + StampButton) + "VIEW ALL (N)" rack drawer
 * - Interactive CONTENT PILLARS chips + tilted red SUBSCRIBE sticker + vintage teal MONTHLY CADENCE stamp
 */
export function YoutubeRightSheet({
  items,
  note,
  handle,
  subscribeHref,
}: {
  items: StoryItem[];
  note: string;
  handle: string;
  subscribeHref: string;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activePillar, setActivePillar] = useState<string | null>(null);
  const [stampRotated, setStampRotated] = useState(false);
  const visible = items.slice(0, 6);
  const activePillarMeta = CONTENT_PILLARS.find((p) => p.id === activePillar) ?? null;

  return (
    <StampChapterProvider itemIds={visible.map((i) => i.id)}>
      <div className="relative flex h-full flex-col justify-between text-[#14110F]">
        {/* 1. Headline + Intro */}
        <div>
          <h3
            className="font-display uppercase text-[#181C24]"
            style={{
              fontSize: c(0.68),
              lineHeight: 0.86,
              letterSpacing: "0.005em",
              transform: "scaleY(1.06)",
              transformOrigin: "left center",
            }}
          >
            YOUTUBE
            <br />
            CREATOR HUB
          </h3>
          <p
            className="font-sans font-medium text-[#14110F]/86"
            style={{ marginTop: c(0.1), fontSize: c(0.185), lineHeight: 1.28 }}
          >
            {cleanEditorialCopy(note)}
          </p>
        </div>

        {/* 2. TOP UPLOADS + 3 Postage Stamp Cards */}
        <div>
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: c(0.1) }}
          >
            <p
              className="font-mono font-bold uppercase text-[#14110F]"
              style={{ fontSize: c(0.145), letterSpacing: "0.08em" }}
            >
              LATEST UPLOADS
            </p>
            {visible.length > 3 ? (
              <button
                type="button"
                data-no-flip="true"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#14110F] font-mono font-semibold uppercase text-[#FFFDF8] transition-colors hover:bg-[#FFFDF8] hover:text-[#14110F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
                style={{
                  padding: `${c(0.035)} ${c(0.11)}`,
                  fontSize: c(0.105),
                  letterSpacing: "0.1em",
                }}
              >
                <Film style={{ width: c(0.13), height: c(0.13) }} aria-hidden="true" />
                <span>View All ({visible.length})</span>
              </button>
            ) : null}
          </div>

          <StampGridTopThree items={visible} />
        </div>

        {/* 3. Bottom Zone: CONTENT PILLARS (Left) + Tilted SUBSCRIBE & Vintage Stamp (Right) */}
        <div
          className="relative flex items-end justify-between border-t border-[#14110F]/18"
          style={{ paddingTop: c(0.16), gap: c(0.12) }}
        >
          {/* Left: Interactive Content Pillars */}
          <div className="w-[56%] shrink-0">
            <p
              className="font-mono font-bold uppercase text-[#14110F]"
              style={{
                fontSize: c(0.145),
                letterSpacing: "0.08em",
                marginBottom: c(0.1),
              }}
            >
              CONTENT PILLARS
            </p>
            <div className="flex flex-wrap" style={{ gap: c(0.07) }}>
              {CONTENT_PILLARS.map((pillar) => {
                const selected = activePillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    data-no-flip="true"
                    aria-pressed={selected}
                    onClick={() =>
                      setActivePillar((prev) =>
                        prev === pillar.id ? null : pillar.id,
                      )
                    }
                    style={{
                      padding: `${c(0.055)} ${c(0.12)}`,
                      fontSize: c(0.11),
                      letterSpacing: "0.06em",
                      boxShadow: selected
                        ? "0 0 0 1.5px #14110F"
                        : "0 2px 5px rgba(20,17,15,0.1)",
                    }}
                    className={`cursor-pointer rounded-md font-mono font-bold uppercase transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F] ${
                      selected
                        ? "bg-[#14110F] text-[#FFFDF8]"
                        : "bg-[#FAF2DE] text-[#14110F]"
                    }`}
                  >
                    {pillar.label}
                  </button>
                );
              })}
            </div>
            <p
              className="mt-1.5 font-sans text-[#14110F]/82"
              style={{ fontSize: c(0.118), lineHeight: 1.25, minHeight: c(0.3) }}
            >
              {activePillarMeta
                ? activePillarMeta.note
                : "Click a pillar or stamp card to watch & stamp."}
            </p>
          </div>

          {/* Right: Tilted SUBSCRIBE sticker + Vintage Teal Seal */}
          <div className="relative flex w-[42%] flex-col items-end" style={{ gap: c(0.08) }}>
            <a
              href={subscribeHref}
              target="_blank"
              rel="noopener noreferrer"
              data-no-flip="true"
              className="group block w-full max-w-[210px] overflow-hidden rounded-lg text-center shadow-[0_2px_6px_rgba(20,17,15,0.16)] transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
              style={{
                transform: "rotate(-7deg)",
                backgroundColor: "#FFFDF8",
                border: "1.5px solid rgba(20, 17, 15, 0.25)",
              }}
            >
              <span
                className="flex items-center justify-center gap-1 font-display uppercase tracking-[0.08em]"
                style={{
                  backgroundColor: "#D6362C",
                  color: "#FFFDF8",
                  padding: `${c(0.045)} ${c(0.08)}`,
                  fontSize: c(0.24),
                  lineHeight: 0.96,
                }}
              >
                <span>SUBSCRIBE</span>
                <ArrowUpRight style={{ width: c(0.16), height: c(0.16) }} aria-hidden="true" />
              </span>
              <span
                className="block truncate font-mono font-bold uppercase"
                style={{
                  backgroundColor: "#FFFDF8",
                  color: "#14110F",
                  padding: `${c(0.035)} ${c(0.08)}`,
                  fontSize: c(0.1),
                }}
              >
                {handle}
              </span>
            </a>

            <button
              type="button"
              data-no-flip="true"
              onClick={() => setStampRotated((prev) => !prev)}
              aria-label="Toggle cadence stamp tilt"
              className="cursor-pointer rounded-md p-0.5 text-center shadow-sm transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
              style={{
                backgroundColor: "#F4F2EA",
                border: "1.5px solid #2C6B63",
                transform: stampRotated ? "rotate(-4deg)" : "rotate(5deg)",
                width: c(1.62),
              }}
            >
              <span className="block rounded-sm border border-dashed border-[#2C6B63]/65 px-1.5 py-0.5 text-[#2C6B63]">
                <span
                  className="block font-mono uppercase opacity-75"
                  style={{ fontSize: c(0.085), letterSpacing: "0.08em" }}
                >
                  MF · ARCHIVE
                </span>
                <span
                  className="block font-display uppercase leading-none"
                  style={{ fontSize: c(0.19) }}
                >
                  MONTHLY VIDEO
                </span>
                <span
                  className="block font-mono uppercase opacity-75"
                  style={{ fontSize: c(0.08), letterSpacing: "0.06em" }}
                >
                  IN THE FLOW
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Full 6-Video Grid Drawer (opened from "View All") */}
        {drawerOpen ? (
          <div
            data-youtube-drawer="true"
            data-no-flip="true"
            className="absolute inset-0 z-20 flex flex-col justify-between overflow-y-auto rounded-[16px] border-[1.5px] border-[#14110F] bg-[#F4EFE4] p-3 text-[#14110F] shadow-[0_2px_6px_rgba(20,17,15,0.16)]"
          >
            <div className="mb-2 flex items-center justify-between border-b border-[#14110F]/15 pb-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#14110F]/75">
                LATEST UPLOADS ({visible.length})
              </span>
              <button
                type="button"
                data-no-flip="true"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close video rack"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[#14110F]/25 bg-white text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <YoutubeRackDrawerGrid items={visible} />
          </div>
        ) : null}
      </div>
    </StampChapterProvider>
  );
}
