"use client";

import React, { useRef, useState } from "react";
import type { ConsumptionBook } from "@/data/consumption";
import type {
  ResolvedConsumptionCreator,
  ResolvedConsumptionVideo,
} from "@/lib/story/consumptionFeed";
import { c } from "@/lib/story/stageUnits";
import { openStoryLightbox } from "@/components/story/Lightbox";
import type { StoryItem } from "@/lib/story/types";

type DrawerCategory = "videos" | "podcasts" | "music" | "comedy";

/* ---------- Custom SVG Doodles (matching reference blueprint) ---------- */

function BlueUnderlineSvg() {
  return (
    <svg
      viewBox="0 0 280 18"
      fill="none"
      aria-hidden="true"
      style={{ width: c(3.95), height: c(0.24), display: "block", marginTop: c(0.03) }}
    >
      <path
        d="M4 13.5C72 5.2 178 2.8 274 8.5"
        stroke="#2C5CC5"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MiniYtScreenDoodle() {
  return (
    <svg
      viewBox="0 0 72 56"
      fill="none"
      aria-hidden="true"
      style={{ width: c(0.95), height: c(0.74), display: "block" }}
    >
      {/* Spark rays above TV */}
      <path
        d="M28 8L26 2M40 7L42 1M52 11L57 6"
        stroke="#18294A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Hand-drawn screen frame */}
      <rect
        x="8"
        y="15"
        width="54"
        height="34"
        rx="8"
        transform="rotate(-4 35 32)"
        fill="#FFFFFF"
        fillOpacity="0.65"
        stroke="#18294A"
        strokeWidth="2.5"
      />
      {/* Play triangle */}
      <path
        d="M31 25.5L43 31.5L31 37.5Z"
        stroke="#18294A"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CurvedArrowDoodle() {
  return (
    <svg
      viewBox="0 0 92 34"
      fill="none"
      aria-hidden="true"
      style={{ width: c(1.18), height: c(0.42), display: "block" }}
    >
      <path
        d="M4 27C28 24 58 18 84 9"
        stroke="#18294A"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M73 5.5L86 8.5L78 19"
        stroke="#18294A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeadphonesDoodle() {
  return (
    <svg
      viewBox="0 0 80 76"
      fill="none"
      aria-hidden="true"
      style={{ width: c(0.95), height: c(0.90), display: "block" }}
    >
      <path
        d="M16 42V34C16 19.6 26.8 10 40 10C53.2 10 64 19.6 64 34V42"
        stroke="#18294A"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path
        d="M21 36C21 24 29 15.5 40 15.5C51 15.5 59 24 59 36"
        stroke="#18294A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Left earcup */}
      <rect
        x="11"
        y="37"
        width="12"
        height="22"
        rx="6"
        transform="rotate(10 17 48)"
        fill="#E9ECF6"
        stroke="#18294A"
        strokeWidth="2.5"
      />
      {/* Right earcup */}
      <rect
        x="57"
        y="37"
        width="12"
        height="22"
        rx="6"
        transform="rotate(-10 63 48)"
        fill="#E9ECF6"
        stroke="#18294A"
        strokeWidth="2.5"
      />
      {/* Sound ticks */}
      <path
        d="M10 64L5 69M20 67L18 73"
        stroke="#18294A"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ---------- Book Shelf Card & Left Page ---------- */

function toBookLightboxItem(book: ConsumptionBook): StoryItem {
  return {
    id: book.id,
    platform: "linkedin",
    kind: "post",
    title: book.isQueueSlot ? `${book.title} — ${book.subtitle ?? "Reading List"}` : `${book.title} — ${book.author}`,
    excerpt: book.note,
    coverSrc: null,
    url: book.url && book.url !== "#roadmap" ? book.url : "#roadmap",
    topic: book.isQueueSlot ? "READING QUEUE" : "BOOK SHELF",
  };
}

function toVideoLightboxItem(video: ResolvedConsumptionVideo): StoryItem {
  return {
    id: video.id,
    platform: "youtube",
    kind: "video",
    title: video.title,
    excerpt: video.channelTitle
      ? `${video.channelTitle}${video.isPlaylist ? " • YouTube Playlist" : ""}`
      : video.isPlaylist
        ? "Curated YouTube Playlist"
        : "Watch on YouTube",
    coverSrc: video.thumbnailUrl,
    url: video.url,
    videoId: video.videoId,
    durationLabel: video.durationLabel,
  };
}

export function ConsumptionLeftBlueprint({
  eyebrow,
  headlineTop,
  headlineBottom,
  intro,
  tagline,
  booksSubtitle,
  books,
}: {
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  intro: string;
  tagline: string;
  booksSubtitle: string;
  books: ConsumptionBook[];
}) {
  const shelfRef = useRef<HTMLDivElement>(null);
  const [booksModalOpen, setBooksModalOpen] = useState(false);

  const nudgeShelf = (dir: -1 | 1) => {
    const el = shelfRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 130, behavior: "smooth" });
  };

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between select-none"
      style={{ color: "#18294A" }}
    >
      {/* Top Eyebrow + Headline + Intro */}
      <div>
        <div
          className="font-mono uppercase tracking-[0.12em]"
          style={{
            fontSize: c(0.165),
            color: "#18294A",
            opacity: 0.78,
            marginBottom: c(0.14),
          }}
        >
          {eyebrow}
        </div>

        <div className="relative flex items-start justify-between">
          <div>
            <h2
              className="font-serif tracking-[-0.025em]"
              style={{
                fontSize: c(0.82),
                lineHeight: 0.92,
                color: "#18294A",
                fontWeight: 500,
              }}
            >
              <span className="block">{headlineTop}</span>
              <span className="block">{headlineBottom}</span>
            </h2>
            <BlueUnderlineSvg />
          </div>

          <div style={{ marginTop: c(0.08), marginRight: c(0.12) }}>
            <MiniYtScreenDoodle />
          </div>
        </div>

        <div
          className="flex items-end justify-between"
          style={{ marginTop: c(0.18), gap: c(0.18) }}
        >
          <p
            className="font-serif"
            style={{
              fontSize: c(0.24),
              lineHeight: 1.32,
              color: "#22314F",
              maxWidth: c(4.65),
            }}
          >
            {intro}
          </p>
          <div className="shrink-0" style={{ paddingBottom: c(0.04) }}>
            <CurvedArrowDoodle />
          </div>
        </div>
      </div>

      {/* Books Shelf Card */}
      <div
        className="relative rounded-2xl border"
        style={{
          backgroundColor: "#F6F1E6",
          borderColor: "#DDD6C7",
          boxShadow: "0 2px 6px rgba(24, 41, 74, 0.06)",
          padding: `${c(0.16)} ${c(0.2)} ${c(0.18)}`,
          marginTop: c(0.12),
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ marginBottom: c(0.16) }}
        >
          <div className="flex items-center" style={{ gap: c(0.14) }}>
            <div
              className="flex items-center justify-center rounded-lg"
              style={{
                width: c(0.42),
                height: c(0.42),
                backgroundColor: "#18294A",
                color: "#FAF7F0",
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: "62%", height: "62%" }}>
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5Zm16 0A2.5 2.5 0 0 0 17.5 3H13v17h4.5a2.5 2.5 0 0 1 2.5 2V5.5Z" />
              </svg>
            </div>
            <div>
              <div
                className="font-sans font-bold"
                style={{ fontSize: c(0.24), lineHeight: 1.1, color: "#141B29" }}
              >
                Books
              </div>
              <div
                className="font-serif"
                style={{ fontSize: c(0.16), lineHeight: 1.15, color: "#575F70" }}
              >
                {booksSubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-no-flip="true"
            onClick={(e) => {
              e.stopPropagation();
              setBooksModalOpen(true);
            }}
            className="rounded-full border font-sans font-medium transition-colors hover:bg-[#EDE6D6]"
            style={{
              fontSize: c(0.155),
              padding: `${c(0.055)} ${c(0.14)}`,
              borderColor: "#C8C1B2",
              backgroundColor: "#FAF7EF",
              color: "#1F2937",
              cursor: "pointer",
            }}
          >
            View All →
          </button>
        </div>

        {/* Books Carousel Row */}
        <div className="relative flex items-center">
          <button
            type="button"
            data-no-flip="true"
            aria-label="Scroll books left"
            onClick={(e) => {
              e.stopPropagation();
              nudgeShelf(-1);
            }}
            className="flex shrink-0 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105"
            style={{
              width: c(0.32),
              height: c(0.32),
              marginRight: c(0.08),
              borderColor: "#D6CFC0",
              backgroundColor: "#FFFFFF",
              color: "#18294A",
              fontSize: c(0.18),
              cursor: "pointer",
            }}
          >
            ‹
          </button>

          <div
            ref={shelfRef}
            data-no-flip="true"
            className="no-scrollbar flex flex-1 items-stretch overflow-x-auto"
            style={{ gap: c(0.14), paddingBottom: c(0.08) }}
          >
            {books.map((book) => (
              <button
                key={book.id}
                type="button"
                data-no-flip="true"
                onClick={(e) => {
                  e.stopPropagation();
                  openStoryLightbox(toBookLightboxItem(book), e.currentTarget);
                }}
                className="group relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[6px] border text-left transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  width: c(1.16),
                  height: c(1.68),
                  padding: `${c(0.14)} ${c(0.11)} ${c(0.11)}`,
                  backgroundColor: book.bgColor,
                  color: book.textColor,
                  borderColor: book.isQueueSlot
                    ? "rgba(24,41,74,0.22)"
                    : "rgba(24,41,74,0.18)",
                  borderStyle: book.isQueueSlot ? "dashed" : "solid",
                  boxShadow: "0 2px 6px rgba(20,25,35,0.12)",
                  cursor: "pointer",
                }}
              >
                {/* Book spine line */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0"
                  style={{
                    width: c(0.07),
                    backgroundColor: "rgba(0,0,0,0.06)",
                    borderRight: "1px solid rgba(0,0,0,0.08)",
                  }}
                />

                <div className="relative z-10 pl-[4px]">
                  <div
                    className="font-serif font-semibold leading-[1.08]"
                    style={{ fontSize: c(0.21), color: book.textColor }}
                  >
                    {book.title}
                  </div>
                  {book.subtitle && (
                    <div
                      className="mt-1 line-clamp-3 font-sans"
                      style={{
                        fontSize: c(0.102),
                        lineHeight: 1.18,
                        color: book.textColor,
                        opacity: 0.74,
                      }}
                    >
                      {book.subtitle}
                    </div>
                  )}
                </div>

                <div className="relative z-10 pl-[4px]">
                  <div
                    className="mb-1 h-[1.5px] w-full"
                    style={{ backgroundColor: book.accentColor, opacity: 0.55 }}
                  />
                  <div
                    className="font-mono uppercase tracking-[0.06em]"
                    style={{
                      fontSize: c(0.102),
                      color: book.isQueueSlot ? book.accentColor : book.textColor,
                      opacity: 0.85,
                    }}
                  >
                    {book.isQueueSlot ? "Queue" : book.author}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            data-no-flip="true"
            aria-label="Scroll books right"
            onClick={(e) => {
              e.stopPropagation();
              nudgeShelf(1);
            }}
            className="flex shrink-0 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105"
            style={{
              width: c(0.32),
              height: c(0.32),
              marginLeft: c(0.08),
              borderColor: "#D6CFC0",
              backgroundColor: "#FFFFFF",
              color: "#18294A",
              fontSize: c(0.18),
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>

        {/* Wood/paper shelf shadow ledge */}
        <div
          aria-hidden="true"
          className="mx-auto rounded-full"
          style={{
            height: c(0.055),
            width: "92%",
            marginTop: c(0.02),
            background:
              "linear-gradient(180deg, rgba(24,41,74,0.12) 0%, rgba(24,41,74,0) 100%)",
          }}
        />
      </div>

      {/* Bottom Tagline Banner + Headphones Doodle */}
      <div
        className="flex items-center justify-between"
        style={{ marginTop: c(0.14), paddingLeft: c(0.18), paddingRight: c(0.28) }}
      >
        <div
          className="relative flex items-center justify-center text-center"
          style={{
            backgroundColor: "#D9DFF5",
            padding: `${c(0.14)} ${c(0.28)}`,
            borderRadius: "10px 14px 8px 12px",
            transform: "rotate(-1.5deg)",
            boxShadow: "0 2px 6px rgba(24,41,74,0.06)",
            maxWidth: c(4.35),
          }}
        >
          <span
            className="font-handwriting"
            style={{
              fontSize: c(0.32),
              lineHeight: 1.05,
              color: "#18294A",
              fontWeight: 600,
            }}
          >
            {tagline}
          </span>
        </div>

        <HeadphonesDoodle />
      </div>

      {/* Books "View All" In-Page Overlay */}
      {booksModalOpen && (
        <div
          data-no-flip="true"
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 flex flex-col rounded-2xl border p-4"
          style={{
            backgroundColor: "#FAF6ED",
            borderColor: "#D5CEC0",
            boxShadow: "0 2px 6px rgba(15,23,42,0.16)",
          }}
        >
          <div className="mb-3 flex items-center justify-between border-b pb-2" style={{ borderColor: "#E5DFD3" }}>
            <div>
              <div className="font-sans text-sm font-bold text-[#18294A]">Book Shelf</div>
              <div className="font-serif text-xs text-[#555E70]">{booksSubtitle}</div>
            </div>
            <button
              type="button"
              data-no-flip="true"
              onClick={() => setBooksModalOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4CEC2] bg-white text-sm font-bold text-[#18294A] hover:bg-[#F3EFE6]"
              aria-label="Close books shelf"
            >
              ×
            </button>
          </div>

          <div className="flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
            {books.map((book) => (
              <button
                key={book.id}
                type="button"
                data-no-flip="true"
                onClick={(e) => {
                  openStoryLightbox(toBookLightboxItem(book), e.currentTarget);
                }}
                className="flex items-start gap-3 rounded-xl border p-2.5 text-left transition-colors hover:bg-[#F3EDE0]"
                style={{ borderColor: "#E2DBD0", backgroundColor: "#FFFFFF" }}
              >
                <div
                  className="flex h-12 w-9 shrink-0 items-center justify-center rounded border text-[10px] font-bold"
                  style={{
                    backgroundColor: book.bgColor,
                    color: book.textColor,
                    borderColor: "rgba(24,41,74,0.16)",
                  }}
                >
                  {book.isQueueSlot ? "NEXT" : "BOOK"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-serif text-sm font-semibold text-[#18294A]">
                    {book.title}{" "}
                    <span className="font-sans text-xs font-normal text-[#64748B]">
                      — {book.author}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 font-sans text-xs text-[#475569]">
                    {book.note}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Creator Avatar Row Helper ---------- */

function CreatorAvatarTile({
  creator,
  compact = false,
}: {
  creator: ResolvedConsumptionCreator;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = creator.name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const tileWidth = compact ? c(0.95) : c(1.06);
  const ringSize = compact ? c(0.76) : c(0.84);

  return (
    <a
      href={creator.url}
      target="_blank"
      rel="noopener noreferrer"
      data-no-flip="true"
      onClick={(e) => e.stopPropagation()}
      className="group flex shrink-0 flex-col items-center text-center"
      style={{ width: tileWidth, cursor: "pointer" }}
      title={`Open ${creator.name} on YouTube`}
    >
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-full transition-transform duration-200 group-hover:scale-105"
        style={{
          width: ringSize,
          height: ringSize,
          padding: "2px",
          border: `2px solid ${creator.ringColor}`,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 2px 6px rgba(15,23,42,0.08)",
        }}
      >
        {creator.avatarUrl && !imgFailed ? (
          <img
            src={creator.avatarUrl}
            alt={creator.name}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center rounded-full font-sans font-bold text-white"
            style={{
              backgroundColor: creator.ringColor,
              fontSize: c(0.24),
            }}
          >
            {initials}
          </div>
        )}
      </div>

      <span
        className="mt-1 line-clamp-2 font-sans font-medium"
        style={{
          fontSize: compact ? c(0.13) : c(0.145),
          lineHeight: 1.15,
          color: "#1F2937",
        }}
      >
        {creator.name}
      </span>
    </a>
  );
}

/* ---------- Right Page Blueprint (4 Trays + Auto-Scrolling Videos + View All Drawer) ---------- */

export function ConsumptionRightBlueprint({
  videosSubtitle,
  videos,
  podcastsSubtitle,
  podcasts,
  musicSubtitle,
  music,
  comedySubtitle,
  comedy,
}: {
  videosSubtitle: string;
  videos: ResolvedConsumptionVideo[];
  podcastsSubtitle: string;
  podcasts: ResolvedConsumptionCreator[];
  musicSubtitle: string;
  music: ResolvedConsumptionCreator[];
  comedySubtitle: string;
  comedy: ResolvedConsumptionCreator[];
}) {
  const [paused, setPaused] = useState(false);
  const [drawer, setDrawer] = useState<DrawerCategory | null>(null);

  const podcastRowRef = useRef<HTMLDivElement>(null);
  const musicRowRef = useRef<HTMLDivElement>(null);
  const comedyRowRef = useRef<HTMLDivElement>(null);

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, dir: 1 | -1 = 1) => {
    const el = ref.current;
    if (!el) return;
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 && dir > 0) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      el.scrollBy({ left: dir * 140, behavior: "smooth" });
    }
  };

  // Duplicate videos array for seamless endless auto-scroll marquee
  const marqueeVideos = [...videos, ...videos];

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between select-none"
      style={{ gap: c(0.12) }}
    >
      {/* Inline scoped CSS for smooth continuous auto-scroll with reduced-motion fallback */}
      <style>{`
        @keyframes consumptionVideosMarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .consumption-marquee-track {
          display: flex;
          width: max-content;
          animation: consumptionVideosMarquee 36s linear infinite;
        }
        .consumption-marquee-track[data-paused="true"],
        .consumption-marquee-viewport:hover .consumption-marquee-track,
        .consumption-marquee-viewport:focus-within .consumption-marquee-track,
        [data-book-turning="true"] .consumption-marquee-track,
        [data-out-of-view="true"] .consumption-marquee-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .consumption-marquee-track {
            animation: none !important;
          }
          .consumption-marquee-viewport {
            overflow-x: auto !important;
          }
        }
      `}</style>

      {/* 1. VIDEOS TRAY (Auto-scrolling) */}
      <section
        aria-label="Favorite YouTube videos and playlists"
        className="flex flex-col justify-between rounded-2xl border"
        style={{
          backgroundColor: "#FAF6ED",
          borderColor: "#E0D8C8",
          padding: `${c(0.11)} ${c(0.16)} ${c(0.1)}`,
          boxShadow: "0 2px 6px rgba(24,41,74,0.04)",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ marginBottom: c(0.08) }}
        >
          <div className="flex items-center" style={{ gap: c(0.12) }}>
            <div
              className="flex items-center justify-center rounded-full"
              style={{
                width: c(0.38),
                height: c(0.38),
                backgroundColor: "#F9E2DF",
                color: "#D92D20",
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: "58%", height: "58%" }}>
                <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.7 12 4.7 12 4.7s-5.9 0-7.6.5a2.8 2.8 0 0 0-2 2C2 8.9 2 12 2 12s0 3.1.4 4.8a2.8 2.8 0 0 0 2 2c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.8 2.8 0 0 0 2-2C22 15.1 22 12 22 12s0-3.1-.4-4.8ZM10 15.2V8.8L15.6 12 10 15.2Z" />
              </svg>
            </div>
            <div>
              <div
                className="font-sans font-bold"
                style={{ fontSize: c(0.22), lineHeight: 1.08, color: "#141B29" }}
              >
                Videos
              </div>
              <div
                className="font-sans"
                style={{ fontSize: c(0.135), lineHeight: 1.15, color: "#5C6475" }}
              >
                {videosSubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-no-flip="true"
            onClick={(e) => {
              e.stopPropagation();
              setDrawer("videos");
            }}
            className="rounded-full border font-sans font-medium transition-colors hover:bg-[#EFE9DC]"
            style={{
              fontSize: c(0.145),
              padding: `${c(0.045)} ${c(0.13)}`,
              borderColor: "#CBC4B5",
              backgroundColor: "#FFFFFF",
              color: "#1F2937",
              cursor: "pointer",
            }}
          >
            View All →
          </button>
        </div>

        {/* Auto-scrolling Video Marquee Strip */}
        <div
          className="consumption-marquee-viewport relative flex items-center overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          data-no-flip="true"
          style={{ paddingBottom: c(0.06) }}
        >
          <div
            className="consumption-marquee-track"
            data-paused={paused || drawer !== null ? "true" : "false"}
            style={{ gap: c(0.1) }}
          >
            {marqueeVideos.map((vid, idx) => (
              <button
                key={`${vid.id}-${idx}`}
                type="button"
                data-no-flip="true"
                onClick={(e) => {
                  e.stopPropagation();
                  openStoryLightbox(toVideoLightboxItem(vid), e.currentTarget);
                }}
                className="group relative shrink-0 overflow-hidden rounded-lg border text-left transition-transform duration-200 hover:scale-[1.03]"
                style={{
                  width: c(1.52),
                  height: c(0.96),
                  borderColor: "rgba(15,23,42,0.18)",
                  backgroundColor: "#141821",
                  cursor: "pointer",
                }}
                title={vid.title}
              >
                {vid.thumbnailUrl ? (
                  <img
                    src={vid.thumbnailUrl}
                    alt={vid.title}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center p-2 text-center font-sans text-[10px] font-semibold text-white"
                    style={{
                      background: "linear-gradient(135deg, #1E293B 0%, #0F172A 100%)",
                    }}
                  >
                    {vid.title}
                  </div>
                )}

                {/* Scrim & bottom title */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(10,12,18,0.12) 0%, rgba(10,12,18,0.82) 100%)",
                  }}
                />

                {vid.isPlaylist && (
                  <span
                    className="absolute left-1.5 top-1.5 rounded px-1 py-0.5 font-mono uppercase tracking-[0.06em] text-white"
                    style={{
                      fontSize: c(0.1),
                      backgroundColor: "rgba(217,45,32,0.92)",
                    }}
                  >
                    Playlist
                  </span>
                )}

                {/* Small play icon top-right */}
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 flex items-center justify-center rounded-full text-white"
                  style={{
                    width: c(0.24),
                    height: c(0.24),
                    backgroundColor: "rgba(15,23,42,0.72)",
                  }}
                >
                  <svg viewBox="0 0 12 12" fill="currentColor" style={{ width: "55%", height: "55%", marginLeft: "1px" }}>
                    <path d="M3 2.2v7.6L9.5 6 3 2.2Z" />
                  </svg>
                </span>

                <span
                  className="absolute inset-x-1.5 bottom-1 line-clamp-2 font-sans font-semibold text-white"
                  style={{ fontSize: c(0.115), lineHeight: 1.15 }}
                >
                  {vid.title}
                </span>
              </button>
            ))}
          </div>

          {/* Right Nudge Arrow (opens View All videos or toggles pause) */}
          <button
            type="button"
            data-no-flip="true"
            aria-label="Browse all saved YouTube videos"
            onClick={(e) => {
              e.stopPropagation();
              setDrawer("videos");
            }}
            className="absolute right-0.5 z-10 flex items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105"
            style={{
              width: c(0.32),
              height: c(0.32),
              borderColor: "#D6CFC0",
              backgroundColor: "#FFFFFF",
              color: "#18294A",
              fontSize: c(0.18),
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>

        {/* Bottom accent bar */}
        <div
          aria-hidden="true"
          className="relative h-[3px] w-full overflow-hidden rounded-full"
          style={{ backgroundColor: "#E6E0D2" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: "26%", backgroundColor: "#2C3545" }}
          />
        </div>
      </section>

      {/* 2. PODCASTS TRAY */}
      <section
        aria-label="Podcasts I listen to"
        className="flex flex-col justify-between rounded-2xl border"
        style={{
          backgroundColor: "#FAF6ED",
          borderColor: "#E0D8C8",
          padding: `${c(0.1)} ${c(0.16)} ${c(0.09)}`,
          boxShadow: "0 2px 6px rgba(24,41,74,0.04)",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ marginBottom: c(0.06) }}
        >
          <div className="flex items-center" style={{ gap: c(0.12) }}>
            <div
              className="flex items-center justify-center rounded-full"
              style={{
                width: c(0.36),
                height: c(0.36),
                backgroundColor: "#E2E0FA",
                color: "#4338CA",
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: "56%", height: "56%" }}>
                <path d="M12 3a3.5 3.5 0 0 0-3.5 3.5v5a3.5 3.5 0 1 0 7 0v-5A3.5 3.5 0 0 0 12 3Zm-6 8.5a1 1 0 1 1 2 0 4 4 0 0 0 8 0 1 1 0 1 1 2 0 6.002 6.002 0 0 1-5 5.917V20h2.5a1 1 0 1 1 0 2h-7a1 1 0 1 1 0-2H11v-2.583A6.002 6.002 0 0 1 6 11.5Z" />
              </svg>
            </div>
            <div>
              <div
                className="font-sans font-bold"
                style={{ fontSize: c(0.21), lineHeight: 1.08, color: "#141B29" }}
              >
                Podcasts
              </div>
              <div
                className="font-sans"
                style={{ fontSize: c(0.13), lineHeight: 1.15, color: "#5C6475" }}
              >
                {podcastsSubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-no-flip="true"
            onClick={(e) => {
              e.stopPropagation();
              setDrawer("podcasts");
            }}
            className="rounded-full border font-sans font-medium transition-colors hover:bg-[#EFE9DC]"
            style={{
              fontSize: c(0.145),
              padding: `${c(0.04)} ${c(0.13)}`,
              borderColor: "#CBC4B5",
              backgroundColor: "#FFFFFF",
              color: "#1F2937",
              cursor: "pointer",
            }}
          >
            View All →
          </button>
        </div>

        <div className="relative flex items-center">
          <div
            ref={podcastRowRef}
            data-no-flip="true"
            className="no-scrollbar flex flex-1 items-start justify-around overflow-x-auto"
            style={{ gap: c(0.08), paddingBottom: c(0.04) }}
          >
            {podcasts.map((creator) => (
              <CreatorAvatarTile key={creator.id} creator={creator} />
            ))}
          </div>

          <button
            type="button"
            data-no-flip="true"
            aria-label="Scroll podcasts"
            onClick={(e) => {
              e.stopPropagation();
              scrollRow(podcastRowRef);
            }}
            className="ml-1 flex shrink-0 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105"
            style={{
              width: c(0.32),
              height: c(0.32),
              borderColor: "#D6CFC0",
              backgroundColor: "#FFFFFF",
              color: "#18294A",
              fontSize: c(0.18),
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>

        <div
          aria-hidden="true"
          className="relative h-[3px] w-full overflow-hidden rounded-full"
          style={{ backgroundColor: "#E6E0D2" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: "36%", backgroundColor: "#4338CA", opacity: 0.7 }}
          />
        </div>
      </section>

      {/* 3. MUSIC TRAY */}
      <section
        aria-label="Music artists I listen to"
        className="flex flex-col justify-between rounded-2xl border"
        style={{
          backgroundColor: "#FAF6ED",
          borderColor: "#E0D8C8",
          padding: `${c(0.1)} ${c(0.16)} ${c(0.09)}`,
          boxShadow: "0 2px 6px rgba(24,41,74,0.04)",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ marginBottom: c(0.06) }}
        >
          <div className="flex items-center" style={{ gap: c(0.12) }}>
            <div
              className="flex items-center justify-center rounded-full"
              style={{
                width: c(0.36),
                height: c(0.36),
                backgroundColor: "#DCFCE7",
                color: "#15803D",
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: "56%", height: "56%" }}>
                <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6Z" />
              </svg>
            </div>
            <div>
              <div
                className="font-sans font-bold"
                style={{ fontSize: c(0.21), lineHeight: 1.08, color: "#141B29" }}
              >
                Music
              </div>
              <div
                className="font-sans"
                style={{ fontSize: c(0.13), lineHeight: 1.15, color: "#5C6475" }}
              >
                {musicSubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-no-flip="true"
            onClick={(e) => {
              e.stopPropagation();
              setDrawer("music");
            }}
            className="rounded-full border font-sans font-medium transition-colors hover:bg-[#EFE9DC]"
            style={{
              fontSize: c(0.145),
              padding: `${c(0.04)} ${c(0.13)}`,
              borderColor: "#CBC4B5",
              backgroundColor: "#FFFFFF",
              color: "#1F2937",
              cursor: "pointer",
            }}
          >
            View All →
          </button>
        </div>

        <div className="relative flex items-center">
          <div
            ref={musicRowRef}
            data-no-flip="true"
            className="no-scrollbar flex flex-1 items-start justify-between overflow-x-auto"
            style={{ gap: c(0.04), paddingBottom: c(0.04) }}
          >
            {music.map((creator) => (
              <CreatorAvatarTile key={creator.id} creator={creator} compact />
            ))}
          </div>

          <button
            type="button"
            data-no-flip="true"
            aria-label="Scroll music artists"
            onClick={(e) => {
              e.stopPropagation();
              scrollRow(musicRowRef);
            }}
            className="ml-1 flex shrink-0 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105"
            style={{
              width: c(0.32),
              height: c(0.32),
              borderColor: "#D6CFC0",
              backgroundColor: "#FFFFFF",
              color: "#18294A",
              fontSize: c(0.18),
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>

        <div
          aria-hidden="true"
          className="relative h-[3px] w-full overflow-hidden rounded-full"
          style={{ backgroundColor: "#E6E0D2" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: "32%", backgroundColor: "#15803D", opacity: 0.7 }}
          />
        </div>
      </section>

      {/* 4. STAND-UP COMEDY TRAY */}
      <section
        aria-label="Stand-up comedians I watch"
        className="flex flex-col justify-between rounded-2xl border"
        style={{
          backgroundColor: "#FAF6ED",
          borderColor: "#E0D8C8",
          padding: `${c(0.1)} ${c(0.16)} ${c(0.09)}`,
          boxShadow: "0 2px 6px rgba(24,41,74,0.04)",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ marginBottom: c(0.06) }}
        >
          <div className="flex items-center" style={{ gap: c(0.12) }}>
            <div
              className="flex items-center justify-center rounded-full"
              style={{
                width: c(0.36),
                height: c(0.36),
                backgroundColor: "#FEF3C7",
                color: "#B45309",
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: "56%", height: "56%" }}>
                <path d="M12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2Zm-3.5 7.5a1.25 1.25 0 1 1-1.25 1.25A1.25 1.25 0 0 1 8.5 9.5Zm7 0a1.25 1.25 0 1 1-1.25 1.25A1.25 1.25 0 0 1 15.5 9.5ZM12 17.5a5 5 0 0 1-4.58-3h9.16A5 5 0 0 1 12 17.5Z" />
              </svg>
            </div>
            <div>
              <div
                className="font-sans font-bold"
                style={{ fontSize: c(0.21), lineHeight: 1.08, color: "#141B29" }}
              >
                Stand-up Comedy
              </div>
              <div
                className="font-sans"
                style={{ fontSize: c(0.13), lineHeight: 1.15, color: "#5C6475" }}
              >
                {comedySubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-no-flip="true"
            onClick={(e) => {
              e.stopPropagation();
              setDrawer("comedy");
            }}
            className="rounded-full border font-sans font-medium transition-colors hover:bg-[#EFE9DC]"
            style={{
              fontSize: c(0.145),
              padding: `${c(0.04)} ${c(0.13)}`,
              borderColor: "#CBC4B5",
              backgroundColor: "#FFFFFF",
              color: "#1F2937",
              cursor: "pointer",
            }}
          >
            View All →
          </button>
        </div>

        <div className="relative flex items-center">
          <div
            ref={comedyRowRef}
            data-no-flip="true"
            className="no-scrollbar flex flex-1 items-start justify-around overflow-x-auto"
            style={{ gap: c(0.08), paddingBottom: c(0.04) }}
          >
            {comedy.map((creator) => (
              <CreatorAvatarTile key={creator.id} creator={creator} />
            ))}
          </div>

          <button
            type="button"
            data-no-flip="true"
            aria-label="Scroll stand-up comedians"
            onClick={(e) => {
              e.stopPropagation();
              scrollRow(comedyRowRef);
            }}
            className="ml-1 flex shrink-0 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105"
            style={{
              width: c(0.32),
              height: c(0.32),
              borderColor: "#D6CFC0",
              backgroundColor: "#FFFFFF",
              color: "#18294A",
              fontSize: c(0.18),
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>

        <div
          aria-hidden="true"
          className="relative h-[3px] w-full overflow-hidden rounded-full"
          style={{ backgroundColor: "#E6E0D2" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: "30%", backgroundColor: "#B45309", opacity: 0.7 }}
          />
        </div>
      </section>

      {/* In-Page "View All" Overlay Drawer */}
      {drawer !== null && (
        <div
          data-no-flip="true"
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 flex flex-col rounded-2xl border p-4"
          style={{
            backgroundColor: "#FAF6ED",
            borderColor: "#D5CEC0",
            boxShadow: "0 2px 6px rgba(15,23,42,0.16)",
          }}
        >
          <div
            className="mb-3 flex items-center justify-between border-b pb-2"
            style={{ borderColor: "#E5DFD3" }}
          >
            <div>
              <div className="font-sans text-sm font-bold text-[#18294A]">
                {drawer === "videos"
                  ? `All Saved Videos & Playlists (${videos.length})`
                  : drawer === "podcasts"
                    ? `Podcasts (${podcasts.length})`
                    : drawer === "music"
                      ? `Music Artists (${music.length})`
                      : `Stand-up Comedians (${comedy.length})`}
              </div>
              <div className="font-sans text-xs text-[#555E70]">
                {drawer === "videos"
                  ? "Click any item to watch in Lightbox"
                  : "Click any creator to open their YouTube channel"}
              </div>
            </div>
            <button
              type="button"
              data-no-flip="true"
              onClick={() => setDrawer(null)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4CEC2] bg-white text-sm font-bold text-[#18294A] hover:bg-[#F3EFE6]"
              aria-label="Close overlay"
            >
              ×
            </button>
          </div>

          {drawer === "videos" ? (
            <div className="grid flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-1">
              {videos.map((vid) => (
                <button
                  key={vid.id}
                  type="button"
                  data-no-flip="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    openStoryLightbox(toVideoLightboxItem(vid), e.currentTarget);
                  }}
                  className="flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-colors hover:bg-[#F5F1E8]"
                  style={{ borderColor: "#E2DBD0" }}
                >
                  <div className="relative aspect-video w-full bg-[#141821]">
                    {vid.thumbnailUrl && (
                      <img
                        src={vid.thumbnailUrl}
                        alt={vid.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                    {vid.isPlaylist && (
                      <span className="absolute left-1.5 top-1.5 rounded bg-[#D92D20] px-1.5 py-0.5 font-mono text-[9px] uppercase text-white">
                        Playlist
                      </span>
                    )}
                    {vid.durationLabel && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 py-0.5 font-mono text-[9px] text-white">
                        {vid.durationLabel}
                      </span>
                    )}
                  </div>
                  <div className="p-2">
                    <div className="line-clamp-2 font-sans text-xs font-semibold text-[#18294A]">
                      {vid.title}
                    </div>
                    {vid.channelTitle && (
                      <div className="mt-0.5 truncate font-sans text-[11px] text-[#64748B]">
                        {vid.channelTitle}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto pr-1">
              {(drawer === "podcasts"
                ? podcasts
                : drawer === "music"
                  ? music
                  : comedy
              ).map((creator) => (
                <a
                  key={creator.id}
                  href={creator.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-no-flip="true"
                  className="flex items-center gap-3 rounded-xl border bg-white p-2.5 transition-colors hover:bg-[#F5F1E8]"
                  style={{ borderColor: "#E2DBD0" }}
                >
                  <div
                    className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 p-0.5"
                    style={{ borderColor: creator.ringColor }}
                  >
                    {creator.avatarUrl ? (
                      <img
                        src={creator.avatarUrl}
                        alt={creator.name}
                        width={44}
                        height={44}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center rounded-full font-sans text-xs font-bold text-white"
                        style={{ backgroundColor: creator.ringColor }}
                      >
                        {creator.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-sans text-xs font-bold text-[#18294A]">
                      {creator.name}
                    </div>
                    <div className="truncate font-mono text-[10px] text-[#64748B]">
                      {creator.handle ?? "YouTube Channel ↗"}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
