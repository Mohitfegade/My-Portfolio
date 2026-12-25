"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Calendar, Sparkles } from "lucide-react";
import { cleanEditorialCopy } from "@/components/story/AboutClient";
import { openStoryLightbox } from "@/components/story/Lightbox";
import { getPeoplesPickId, PeoplesPickBadge } from "@/components/story/PeoplesPick";
import { StampButton } from "@/components/story/StampButton";
import { StampChapterProvider, useChapterStamps } from "@/components/story/useStamps";
import { c } from "@/lib/story/stageUnits";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

function formatPostDate(raw?: string): string {
  if (!raw || isTodo(raw)) return "";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (isoMatch) {
    const dt = new Date(
      Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])),
    );
    if (!Number.isNaN(dt.getTime())) {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(dt);
    }
  }
  return raw;
}

/**
 * Interactive Left Page for the LinkedIn chapter matching the editorial blueprint:
 * - Subtle top index `03 / LINKEDIN`
 * - Two large editorial serif stats pulled strictly from real data (curated dispatches + community roles)
 * - Clean narrative intro
 * - Rounded interactive profile card (`MOHIT FEGADE @handle`, avatar, interactive focus pills)
 */
export function LinkedinLeftBlueprint({
  fullName,
  handleSlug,
  portraitSrc,
  portraitFallbackSrc,
  note,
  roles,
  items,
}: {
  fullName: string;
  handleSlug: string;
  portraitSrc: string;
  portraitFallbackSrc: string;
  note: string;
  roles: readonly string[];
  items: StoryItem[];
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeMetric, setActiveMetric] = useState<"dispatches" | "roles" | null>(
    null,
  );
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const resolvedPortrait = imgFailed || !portraitSrc ? portraitFallbackSrc : portraitSrc;

  return (
    <div
      className="relative flex h-full flex-col justify-between text-[#14110F]"
      style={{ gap: c(0.12) }}
    >
      {/* Top chapter eyebrow */}
      <p
        className="font-mono font-medium uppercase text-[#14110F]/65"
        style={{ fontSize: c(0.165), letterSpacing: "0.14em" }}
      >
        03 / LINKEDIN
      </p>

      {/* Two giant serif editorial stat blocks */}
      <div className="my-auto flex flex-col" style={{ gap: c(0.24) }}>
        {/* Stat 1: Curated Dispatches */}
        <button
          type="button"
          data-no-flip="true"
          aria-pressed={activeMetric === "dispatches"}
          onClick={() =>
            setActiveMetric((prev) =>
              prev === "dispatches" ? null : "dispatches",
            )
          }
          className="group cursor-pointer text-left transition-transform duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#275CB5]"
        >
          <span
            className="block font-serif font-bold tabular-nums text-[#275CB5]"
            style={{ fontSize: c(2.05), lineHeight: 0.84, letterSpacing: "-0.02em" }}
          >
            {String(items.length).padStart(2, "0")}
          </span>
          <span
            className="mt-1.5 block font-serif text-[#14110F]"
            style={{ fontSize: c(0.46), lineHeight: 1.05 }}
          >
            curated build dispatches
          </span>
        </button>

        {/* Stat 2: Active Community Roles */}
        <button
          type="button"
          data-no-flip="true"
          aria-pressed={activeMetric === "roles"}
          onClick={() =>
            setActiveMetric((prev) => (prev === "roles" ? null : "roles"))
          }
          className="group cursor-pointer text-left transition-transform duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#18294A]"
        >
          <span
            className="block font-serif font-bold tabular-nums text-[#18294A]"
            style={{ fontSize: c(2.05), lineHeight: 0.84, letterSpacing: "-0.02em" }}
          >
            {String(roles.length).padStart(2, "0")}
          </span>
          <span
            className="mt-1.5 block font-serif text-[#14110F]"
            style={{ fontSize: c(0.46), lineHeight: 1.05 }}
          >
            community &amp; tech roles
          </span>
        </button>

        {/* Description / dynamic drill-down note */}
        <p
          className="max-w-[96%] font-serif text-[#14110F]/84"
          style={{ fontSize: c(0.245), lineHeight: 1.3 }}
        >
          {activeMetric === "roles"
            ? roles.join(" · ")
            : activeMetric === "dispatches"
              ? items.map((i) => i.topic || i.title).join(" · ")
              : cleanEditorialCopy(note)}
        </p>
      </div>

      {/* Bottom rounded interactive author profile card */}
      <div
        className="flex items-center rounded-2xl border border-[#14110F]/14 bg-[#F2EEE4] shadow-[0_3px_10px_rgba(20,17,15,0.06)]"
        style={{ padding: `${c(0.18)} ${c(0.22)}`, gap: c(0.18) }}
      >
        <div
          className="relative shrink-0 overflow-hidden rounded-full border border-[#14110F]/20 bg-[#275CB5]"
          style={{ width: c(0.92), height: c(0.92) }}
        >
          <Image
            src={resolvedPortrait}
            alt={fullName}
            fill
            sizes="76px"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="object-cover object-top"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline" style={{ gap: c(0.09) }}>
            <span
              className="font-display uppercase text-[#14110F]"
              style={{ fontSize: c(0.31), lineHeight: 1 }}
            >
              {fullName}
            </span>
            <span
              className="truncate font-mono text-[#14110F]/65"
              style={{ fontSize: c(0.165) }}
            >
              @{handleSlug}
            </span>
          </div>

          <p
            className="truncate font-sans text-[#14110F]/76"
            style={{ fontSize: c(0.17), marginTop: c(0.03) }}
          >
            B.Tech CSE · Full-stack Builder
          </p>

          <div className="mt-2 flex flex-wrap" style={{ gap: c(0.08) }}>
            {["BUILD IN PUBLIC", "HACKATHONS & AI"].map((tag) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  data-no-flip="true"
                  aria-pressed={selected}
                  onClick={() =>
                    setActiveTag((prev) => (prev === tag ? null : tag))
                  }
                  style={{
                    padding: `${c(0.04)} ${c(0.13)}`,
                    fontSize: c(0.125),
                    letterSpacing: "0.06em",
                  }}
                  className={`cursor-pointer rounded-full border font-mono font-semibold uppercase transition-colors ${
                    selected
                      ? "border-[#275CB5] bg-[#275CB5] text-[#FFFDF8]"
                      : "border-[#14110F]/18 bg-[#FFFDF8] text-[#14110F]/82 hover:border-[#275CB5]"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function EditorialLinkedinCard({
  item,
  index,
  isPeoplesPick,
}: {
  item: StoryItem;
  index: number;
  isPeoplesPick: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const dateLabel = formatPostDate(item.dateISO);
  const numPrefix = `#${String(index + 1).padStart(2, "0")}`;
  const hasCover = Boolean(item.coverSrc && !isTodo(item.coverSrc) && !imgFailed);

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
      aria-label={`Read LinkedIn dispatch: ${item.title}`}
      className="group relative flex cursor-pointer flex-col justify-between rounded-xl border border-[#14110F]/16 bg-[#FFFDF8] text-left shadow-[0_3px_12px_rgba(20,17,15,0.06)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#275CB5] hover:shadow-[0_8px_20px_-8px_rgba(39,92,181,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275CB5]"
      style={{ padding: `${c(0.2)} ${c(0.22)}` }}
    >
      {isPeoplesPick ? (
        <div className="pointer-events-none absolute -top-3 -right-3 z-20">
          <PeoplesPickBadge />
        </div>
      ) : null}

      <div className="flex items-start justify-between" style={{ gap: c(0.18) }}>
        <div className="min-w-0 flex-1">
          <p
            className="font-mono font-medium uppercase text-[#14110F]/58"
            style={{ fontSize: c(0.145), letterSpacing: "0.08em" }}
          >
            {numPrefix} / {(item.topic || "DISPATCH").toUpperCase()}
          </p>

          <h4
            className="mt-1.5 line-clamp-2 font-sans font-bold text-[#14110F] group-hover:text-[#275CB5]"
            style={{ fontSize: c(0.32), lineHeight: 1.12 }}
          >
            {item.title}
          </h4>

          {item.excerpt && !isTodo(item.excerpt) ? (
            <p
              className="mt-1.5 line-clamp-2 font-sans text-[#14110F]/76"
              style={{ fontSize: c(0.185), lineHeight: 1.3 }}
            >
              {item.excerpt}
            </p>
          ) : null}
        </div>

        {hasCover && item.coverSrc ? (
          <div
            className="relative shrink-0 overflow-hidden rounded-lg border border-[#14110F]/14 bg-[#E9E3DA]"
            style={{ width: c(1.36), height: c(1.18) }}
          >
            <Image
              src={item.coverSrc}
              alt=""
              fill
              sizes="120px"
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ) : null}
      </div>

      {/* Bottom footer row: metadata + full-size StampButton */}
      <div
        className="mt-2.5 flex items-center justify-between border-t border-[#14110F]/10 pt-2"
        style={{ gap: c(0.12) }}
      >
        <div
          className="flex min-w-0 items-center font-mono text-[#14110F]/65"
          style={{ gap: c(0.12), fontSize: c(0.14) }}
        >
          {dateLabel ? (
            <span className="inline-flex items-center gap-1.5 truncate">
              <Calendar style={{ width: c(0.15), height: c(0.15) }} aria-hidden="true" />
              {dateLabel}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 truncate">
              <Sparkles style={{ width: c(0.15), height: c(0.15) }} aria-hidden="true" />
              Read story
            </span>
          )}
        </div>

        <div className="shrink-0">
          <StampButton itemId={item.id} title={item.title} />
        </div>
      </div>
    </article>
  );
}

function LinkedinRightInner({
  items,
  profileUrl,
  handleSlug,
}: {
  items: StoryItem[];
  profileUrl: string;
  handleSlug: string;
}) {
  const { stamps, enabled } = useChapterStamps();
  const [pageIdx, setPageIdx] = useState(0);

  const sorted = [...items].sort((a, b) => {
    const aCount = stamps[a.id]?.count ?? 0;
    const bCount = stamps[b.id]?.count ?? 0;
    return bCount - aCount;
  });

  const pickId = enabled
    ? getPeoplesPickId(
        stamps,
        sorted.map((i) => i.id),
      )
    : null;

  const pageSize = 2;
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePageIdx = Math.min(pageIdx, totalPages - 1);
  const start = safePageIdx * pageSize;
  const visibleSlice = sorted.slice(start, start + pageSize);

  return (
    <div
      className="relative flex h-full flex-col justify-between text-[#14110F]"
      style={{ gap: c(0.14) }}
    >
      {/* Top Bar: FEATURED POSTS + • LINKEDIN badge */}
      <div className="flex items-start justify-between" style={{ gap: c(0.14) }}>
        <div>
          <h3
            className="font-display uppercase text-[#14110F]"
            style={{ fontSize: c(0.54), lineHeight: 0.9 }}
          >
            FEATURED POSTS
          </h3>
          <p
            className="font-mono uppercase text-[#14110F]/62"
            style={{
              fontSize: c(0.16),
              letterSpacing: "0.08em",
              marginTop: c(0.05),
            }}
          >
            {sorted.length} DISPATCHES IN 2026
          </p>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#14110F]/20 bg-[#FFFDF8] font-mono font-semibold uppercase text-[#14110F]"
          style={{
            padding: `${c(0.065)} ${c(0.16)}`,
            fontSize: c(0.145),
            letterSpacing: "0.1em",
          }}
        >
          <span
            aria-hidden="true"
            className="rounded-full bg-[#275CB5]"
            style={{ width: c(0.095), height: c(0.095) }}
          />
          LINKEDIN
        </span>
      </div>

      {/* 2 Spacious Editorial Post Cards */}
      <div className="my-auto flex flex-col" style={{ gap: c(0.2) }}>
        {visibleSlice.map((item, idx) => (
          <EditorialLinkedinCard
            key={item.id}
            item={item}
            index={start + idx}
            isPeoplesPick={pickId === item.id}
          />
        ))}
      </div>

      {/* Bottom Row: Connect CTA card (left) + crisp page switcher (right, if >2 posts) */}
      <div className="flex items-center justify-between" style={{ gap: c(0.14) }}>
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-no-flip="true"
          className="group inline-flex items-center rounded-xl border border-[#14110F]/18 bg-[#F2EEE4] shadow-[0_2px_8px_rgba(20,17,15,0.06)] transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-[#275CB5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275CB5]"
          style={{ padding: `${c(0.11)} ${c(0.18)}`, gap: c(0.14) }}
        >
          <span
            className="flex shrink-0 items-center justify-center rounded-md bg-[#275CB5] font-sans font-extrabold text-[#FFFDF8]"
            style={{ width: c(0.48), height: c(0.48), fontSize: c(0.25) }}
            aria-hidden="true"
          >
            in
          </span>
          <span className="leading-tight">
            <span
              className="flex items-center gap-1 font-sans font-bold text-[#14110F] group-hover:text-[#275CB5]"
              style={{ fontSize: c(0.185) }}
            >
              <span>Connect on LinkedIn</span>
              <ArrowUpRight style={{ width: c(0.16), height: c(0.16) }} aria-hidden="true" />
            </span>
            <span
              className="block font-mono text-[#14110F]/68"
              style={{ fontSize: c(0.14) }}
            >
              /in/{handleSlug}
            </span>
          </span>
        </a>

        {totalPages > 1 ? (
          <div className="flex items-center" style={{ gap: c(0.08) }}>
            {Array.from({ length: totalPages }).map((_, i) => {
              const active = i === safePageIdx;
              return (
                <button
                  key={i}
                  type="button"
                  data-no-flip="true"
                  aria-pressed={active}
                  onClick={() => setPageIdx(i)}
                  className={`cursor-pointer rounded-full border font-mono font-semibold uppercase transition-colors ${
                    active
                      ? "border-[#14110F] bg-[#14110F] text-[#FFFDF8]"
                      : "border-[#14110F]/22 bg-[#FFFDF8] text-[#14110F]/78 hover:border-[#275CB5]"
                  }`}
                  style={{
                    padding: `${c(0.055)} ${c(0.14)}`,
                    fontSize: c(0.13),
                    letterSpacing: "0.08em",
                  }}
                >
                  {String(i * pageSize + 1).padStart(2, "0")}–
                  {String(Math.min(sorted.length, (i + 1) * pageSize)).padStart(
                    2,
                    "0",
                  )}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function LinkedinRightList({
  items,
  profileUrl,
  handleSlug,
}: {
  items: StoryItem[];
  profileUrl: string;
  handleSlug: string;
}) {
  const visible = items.slice(0, 5);
  return (
    <StampChapterProvider itemIds={visible.map((i) => i.id)}>
      <LinkedinRightInner
        items={visible}
        profileUrl={profileUrl}
        handleSlug={handleSlug}
      />
    </StampChapterProvider>
  );
}

export { PostCard } from "@/components/story/PostCard";
