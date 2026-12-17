"use client";

import { useState, type Ref } from "react";
import Image from "next/image";
import ActivityRing from "@/components/ActivityRing";
import CoinFlip from "@/components/activity/flip/CoinFlip";
import RiseBars from "@/components/activity/flip/RiseBars";
import RollNumber from "@/components/activity/flip/RollNumber";
import SwapText from "@/components/activity/flip/SwapText";
import {
  AVATAR_FLIP_DURATION_MS,
  AVATAR_FLIP_MID_SCALE,
  AVATAR_FLIP_START_MS,
  AVATAR_PERSPECTIVE_PX,
  MAX_ROWS,
  ROW_FLIP_BASE_DELAY_MS,
  ROW_FLIP_DURATION_MS,
  ROW_FLIP_STAGGER_MS,
} from "@/lib/activity/flipTimeline";
import type { PanelModel } from "@/lib/activity/types";

export interface PanelFrameProps {
  current: PanelModel;
  incoming: PanelModel | null;
  runId: number;
  isFlipping: boolean;
  inView: boolean;
  reducedMotion: boolean;
  speedFactor?: number;
  cardRef?: Ref<HTMLDivElement>;
  panelId?: string;
  tabId?: string;
}

function PlatformIcon({ iconKey }: { iconKey: PanelModel["iconKey"] }) {
  const iconClass =
    "h-5 w-5 shrink-0 text-[#14110F] transition-colors group-hover:text-[#FF6A13]";

  if (iconKey === "leetcode") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={iconClass}
      >
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
      </svg>
    );
  }

  if (iconKey === "youtube") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={iconClass}
      >
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={iconClass}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      />
    </svg>
  );
}

function PanelAvatar({
  avatar,
  identity,
}: {
  avatar: PanelModel["avatar"];
  identity: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(avatar.src && failedSrc !== avatar.src);
  const initial = identity.replace(/^@/, "").slice(0, 1).toUpperCase() || "M";

  if (showImage && avatar.src) {
    return (
      <Image
        src={avatar.src}
        alt={avatar.alt}
        width={128}
        height={128}
        unoptimized
        loading="lazy"
        onError={() => setFailedSrc(avatar.src)}
        className="h-28 w-28 rounded-full border border-[#14110F]/15 bg-[#FAF7F2] object-cover shadow-[0_6px_14px_rgba(20,17,15,0.10)] md:h-[128px] md:w-[128px]"
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={avatar.alt}
      className="flex h-28 w-28 items-center justify-center rounded-full border border-[#14110F]/15 bg-[#E9E3DA] font-display text-4xl text-[#14110F] shadow-[0_6px_14px_rgba(20,17,15,0.10)] md:h-[128px] md:w-[128px] md:text-5xl"
    >
      {initial}
    </div>
  );
}

export function PanelFrame({
  current,
  incoming,
  runId,
  isFlipping,
  inView,
  reducedMotion,
  speedFactor = 1,
  cardRef,
  panelId,
  tabId,
}: PanelFrameProps) {
  const activePanel = isFlipping && incoming ? incoming : current;
  const targetPanel = incoming ?? current;

  const currentRows = current.rows.slice(0, MAX_ROWS);
  const incomingRows = incoming ? incoming.rows.slice(0, MAX_ROWS) : [];
  const rowCount =
    isFlipping && incoming
      ? Math.min(MAX_ROWS, Math.max(currentRows.length, incomingRows.length))
      : currentRows.length;

  const currentStats = current.stats;
  const incomingStats = incoming ? incoming.stats : [];
  const statCount =
    isFlipping && incoming
      ? Math.max(currentStats.length, incomingStats.length)
      : currentStats.length;

  const hasHeaderRange = Boolean(
    current.header.range || incoming?.header.range,
  );
  const hasLeftExtra = Boolean(current.leftExtra || incoming?.leftExtra);
  const hasRightHeading = Boolean(
    current.rightHeading || incoming?.rightHeading,
  );
  const hasRightExtra = Boolean(current.rightExtra || incoming?.rightExtra);

  const hasOuterPanelId = Boolean(panelId && panelId !== "activity-card");
  const isTabPanel = Boolean(panelId || tabId);

  const cardNode = (
    <div
      id="activity-card"
      ref={cardRef}
      role={!hasOuterPanelId && isTabPanel ? "tabpanel" : undefined}
      aria-labelledby={!hasOuterPanelId ? tabId : undefined}
      aria-busy={isFlipping || undefined}
      style={{
        background: "linear-gradient(180deg, #FFFDF8 0%, #F5F1EA 100%)",
      }}
      className="rounded-[28px] border-[1.5px] border-[#14110F] p-5 sm:p-6 md:flex md:h-[760px] md:flex-col md:justify-between md:p-5 lg:h-[540px] lg:px-[36px] lg:py-[28px]"
    >
      {activePanel.hoverCss ? <style>{activePanel.hoverCss}</style> : null}

      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 md:grid md:grid-cols-[minmax(0,auto)_minmax(0,1fr)_minmax(0,auto)] md:items-start md:gap-3 lg:grid-cols-[minmax(0,28fr)_minmax(0,44fr)_minmax(0,28fr)] lg:items-start lg:gap-6">
        <a
          href={activePanel.header.profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={isFlipping ? -1 : undefined}
          className="group inline-flex items-center gap-2.5 whitespace-nowrap rounded-md transition-colors hover:text-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          <PlatformIcon iconKey={activePanel.iconKey} />
          <span className="flex flex-col">
            <SwapText
              from={current.header.identity}
              to={targetPanel.header.identity}
              play={isFlipping}
              runId={runId}
              speedFactor={speedFactor}
              reducedMotion={reducedMotion}
              className="font-sans text-[15px] font-bold leading-tight text-[#14110F] transition-colors group-hover:text-[#FF6A13]"
            />
            <SwapText
              from={current.header.since}
              to={targetPanel.header.since}
              play={isFlipping}
              runId={runId}
              speedFactor={speedFactor}
              reducedMotion={reducedMotion}
              className="font-sans text-xs leading-tight text-[#14110F]/65"
            />
          </span>
        </a>

        <SwapText
          from={current.header.caption}
          to={targetPanel.header.caption}
          play={isFlipping}
          runId={runId}
          speedFactor={speedFactor}
          reducedMotion={reducedMotion}
          className="text-center font-sans text-xs leading-tight text-[#14110F]/65 lg:whitespace-nowrap"
        />

        {hasHeaderRange ? (
          <SwapText
            from={current.header.range || "\u00A0"}
            to={targetPanel.header.range || "\u00A0"}
            play={isFlipping}
            runId={runId}
            speedFactor={speedFactor}
            reducedMotion={reducedMotion}
            className="text-right font-sans text-sm font-bold leading-tight text-[#14110F] whitespace-nowrap"
          />
        ) : (
          <span aria-hidden="true" />
        )}
      </div>

      {/* Middle 3-column grid */}
      <div className="mt-2 grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_300px] md:gap-3 lg:mt-2 lg:grid-cols-[minmax(0,28fr)_minmax(0,44fr)_minmax(0,28fr)] lg:gap-6">
        {/* Left column (28%): Avatar + leftExtra */}
        <div className="flex flex-col items-center justify-center">
          <CoinFlip
            from={
              <PanelAvatar
                avatar={current.avatar}
                identity={current.header.identity}
              />
            }
            to={
              <PanelAvatar
                avatar={targetPanel.avatar}
                identity={targetPanel.header.identity}
              />
            }
            play={isFlipping}
            runId={runId}
            delayMs={AVATAR_FLIP_START_MS}
            durationMs={AVATAR_FLIP_DURATION_MS}
            speedFactor={speedFactor}
            reducedMotion={reducedMotion}
            perspectivePx={AVATAR_PERSPECTIVE_PX}
            midScale={AVATAR_FLIP_MID_SCALE}
          />

          {hasLeftExtra ? (
            <SwapText
              from={current.leftExtra ?? null}
              to={targetPanel.leftExtra ?? null}
              play={isFlipping}
              runId={runId}
              speedFactor={speedFactor}
              reducedMotion={reducedMotion}
              className="flex w-full justify-center"
            />
          ) : null}
        </div>

        {/* Center column (44%): ActivityRing */}
        <div className="flex items-center justify-center">
          <ActivityRing
            ring={current.ring}
            incomingRing={incoming?.ring ?? null}
            play={isFlipping}
            runId={runId}
            inView={inView}
            reducedMotion={reducedMotion}
            speedFactor={speedFactor}
          />
        </div>

        {/* Right column (28%): rightHeading + up to MAX_ROWS paired rows + rightExtra */}
        <div className="min-w-0 md:col-span-2 lg:col-span-1">
          {hasRightHeading ? (
            <SwapText
              from={current.rightHeading ?? "\u00A0"}
              to={targetPanel.rightHeading ?? "\u00A0"}
              play={isFlipping}
              runId={runId}
              speedFactor={speedFactor}
              reducedMotion={reducedMotion}
              className="mb-1.5 font-sans text-[12px] font-bold leading-tight text-[#14110F]"
            />
          ) : null}

          <div
            className={
              hasRightExtra
                ? "md:grid md:grid-cols-2 md:items-start md:gap-6 lg:block"
                : undefined
            }
          >
            {rowCount > 0 ? (
              <div
                className={
                  !hasRightExtra && rowCount >= 4
                    ? "space-y-0 md:grid md:grid-cols-2 md:gap-x-4 md:space-y-0 lg:block"
                    : "space-y-0"
                }
              >
                {Array.from({ length: rowCount }, (_, i) => {
                  const fromRow = currentRows[i];
                  const toRow =
                    isFlipping && incoming ? incomingRows[i] : fromRow;
                  const fromNode = fromRow ? (
                    fromRow.node
                  ) : (
                    <div className="h-[56px]" aria-hidden="true" />
                  );
                  const toNode = toRow ? (
                    toRow.node
                  ) : (
                    <div className="h-[56px]" aria-hidden="true" />
                  );

                  return (
                    <CoinFlip
                      key={i}
                      from={fromNode}
                      to={toNode}
                      play={isFlipping}
                      runId={runId}
                      delayMs={ROW_FLIP_BASE_DELAY_MS + i * ROW_FLIP_STAGGER_MS}
                      durationMs={ROW_FLIP_DURATION_MS}
                      speedFactor={speedFactor}
                      reducedMotion={reducedMotion}
                      perspectivePx={AVATAR_PERSPECTIVE_PX}
                      midScale={AVATAR_FLIP_MID_SCALE}
                    />
                  );
                })}
              </div>
            ) : null}

            {hasRightExtra ? (
              <RiseBars
                from={current.rightExtra ?? null}
                to={targetPanel.rightExtra ?? null}
                play={isFlipping}
                runId={runId}
                speedFactor={speedFactor}
                reducedMotion={reducedMotion}
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* Bottom section: Stat strip + footnote */}
      <div className="mt-[12px] border-t border-[#14110F]/12 pt-[10px] md:mt-2 md:pt-2 lg:mt-[12px] lg:pt-[10px]">
        <dl className="grid grid-cols-2 divide-y divide-[#14110F]/12 md:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:divide-y-0 lg:divide-x">
          {Array.from({ length: statCount }, (_, idx) => (
            <RollNumber
              key={idx}
              from={currentStats[idx] ?? null}
              to={
                isFlipping && incoming
                  ? (incomingStats[idx] ?? null)
                  : (currentStats[idx] ?? null)
              }
              play={isFlipping}
              runId={runId}
              index={idx}
              speedFactor={speedFactor}
              reducedMotion={reducedMotion}
              initialActive={inView}
            />
          ))}
        </dl>

        <SwapText
          from={current.footnote}
          to={targetPanel.footnote}
          play={isFlipping}
          runId={runId}
          speedFactor={speedFactor}
          reducedMotion={reducedMotion}
          className="mt-[12px] font-mono text-[12px] leading-snug text-[#14110F]/65 md:mt-2 lg:mt-[12px] lg:truncate"
        />
      </div>
    </div>
  );

  if (hasOuterPanelId) {
    return (
      <div id={panelId} role="tabpanel" aria-labelledby={tabId}>
        {cardNode}
      </div>
    );
  }

  return cardNode;
}

export default PanelFrame;
