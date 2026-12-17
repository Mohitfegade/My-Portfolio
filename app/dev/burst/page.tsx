"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notFound } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { Flame, Sparkles, Trash2, Wind } from "lucide-react";
import { BurstGlyph } from "@/components/BurstGlyph";
import { BurstLayer } from "@/components/BurstLayer";
import { LogoChip } from "@/components/LogoChip";
import { Vacuum } from "@/components/Vacuum";
import { getBurstPack } from "@/data/burstPacks";
import { SKILLS_COPY, skills } from "@/data/skills";
import { useMess } from "@/hooks/useMess";
import { useVacuumClean } from "@/hooks/useVacuumClean";
import { getBurstTones, outlineTextColor } from "@/lib/skillColors";
import { resolveSkillLogo } from "@/lib/skillLogos";
import { shouldRenderTodoValue } from "@/lib/todo";
import type { SkillItem, SkillTab } from "@/types/skills";

const PLAYGROUND_HEIGHT_PX = 360;
const DESKTOP_ITEM_CAP = 500;
const MOBILE_ITEM_CAP = 150;
const DESKTOP_COUNTS = { pills: 12, glyphs: 8, logos: 3 } as const; // 23
const MOBILE_COUNTS = { pills: 7, glyphs: 5, logos: 2 } as const; // 14

interface SkillBurstCardData {
  skill: SkillItem;
  logoSrc?: string;
  brandHex: string | null;
  pack: ReturnType<typeof getBurstPack>;
  tones: ReturnType<typeof getBurstTones>;
  overLimitPills: string[];
}

export default function DevBurstPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const osReducedMotion = Boolean(useReducedMotion());
  const [simulateReducedMotion, setSimulateReducedMotion] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [tabFilter, setTabFilter] = useState<"all" | SkillTab>("all");
  const [activeSkillId, setActiveSkillId] = useState<string>(
    skills[0]?.id ?? "react",
  );
  const [canvasWidth, setCanvasWidth] = useState<number>(960);
  const [lastBurstStats, setLastBurstStats] = useState<{
    skillName: string;
    pills: number;
    glyphs: number;
    logos: number;
  } | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const effectiveReducedMotion = osReducedMotion || simulateReducedMotion;

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setCanvasWidth(el.clientWidth);
      }
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(() => {
      updateWidth();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobilePreview]);

  const itemCap = mobilePreview ? MOBILE_ITEM_CAP : DESKTOP_ITEM_CAP;

  const {
    items,
    rings,
    spawn,
    removeItems,
    clear,
    registerItemElement,
  } = useMess({
    maxTags: itemCap,
    reducedMotion: effectiveReducedMotion,
  });

  const {
    vacuumState,
    vacuumX,
    vacuumY,
    wheelSpinDeg,
    bubbleText,
    showBubble,
    showVacuumForMess,
    startClean,
  } = useVacuumClean({
    items,
    canvasWidth,
    messTop: 0,
    messHeight: PLAYGROUND_HEIGHT_PX,
    containerRef: canvasRef,
    reducedMotion: effectiveReducedMotion,
    onRemoveItems: removeItems,
    onClearAllItems: clear,
  });

  const cards = useMemo<SkillBurstCardData[]>(() => {
    return skills
      .filter((skill) => shouldRenderTodoValue(skill.name))
      .map((skill) => {
        const resolvedLogo = resolveSkillLogo(skill.id, undefined, skill.tileTone);
        const pack = getBurstPack(skill.id, skill.name);
        const tones = getBurstTones(skill.id);
        const overLimitPills = pack.pills.filter((word) => word.length > 14);
        return {
          skill,
          logoSrc: resolvedLogo.src ?? undefined,
          brandHex: resolvedLogo.brandHex,
          pack,
          tones,
          overLimitPills,
        };
      });
  }, []);

  const skillGroupCards = useMemo(
    () => cards.filter((c) => c.skill.tab === "skills"),
    [cards],
  );
  const appGroupCards = useMemo(
    () => cards.filter((c) => c.skill.tab === "apps"),
    [cards],
  );

  const visibleGroups = useMemo(() => {
    const groups = [
      {
        id: "skills" as const,
        title: `${SKILLS_COPY.tabs[0].label} Group`,
        items: skillGroupCards,
      },
      {
        id: "apps" as const,
        title: `${SKILLS_COPY.tabs[1].label} Group`,
        items: appGroupCards,
      },
    ];
    if (tabFilter === "all") return groups;
    return groups.filter((group) => group.id === tabFilter);
  }, [appGroupCards, skillGroupCards, tabFilter]);

  const fireBurst = useCallback(
    (skillId: string, customOrigin?: { x: number; y: number }, scrollToCanvas = false) => {
      const card = cards.find((c) => c.skill.id === skillId);
      if (!card) return;

      setActiveSkillId(skillId);

      const canvasEl = canvasRef.current;
      const width = canvasEl?.clientWidth || (mobilePreview ? 390 : 960);
      const height = canvasEl?.clientHeight || PLAYGROUND_HEIGHT_PX;
      const isCompact = mobilePreview || width < 640;

      const counts = isCompact ? MOBILE_COUNTS : DESKTOP_COUNTS;
      setLastBurstStats({
        skillName: card.skill.name,
        pills: counts.pills,
        glyphs: counts.glyphs,
        logos: counts.logos,
      });

      if (scrollToCanvas && canvasEl) {
        canvasEl.scrollIntoView({
          behavior: effectiveReducedMotion ? "auto" : "smooth",
          block: "nearest",
        });
      }

      if (effectiveReducedMotion) {
        return;
      }

      const originX = customOrigin?.x ?? Math.round(width * 0.5);
      const originY = customOrigin?.y ?? Math.round(height * 0.5);

      spawn(
        { x: originX, y: originY },
        {
          id: card.skill.id,
          pack: card.pack,
          tones: card.tones,
          canvas: { w: width, h: height },
          keepClear: {
            x: 10,
            y: 8,
            width: Math.min(280, Math.round(width * 0.65)),
            height: 40,
          },
          isMobile: isCompact,
          appName: card.skill.name,
        },
      );

      showVacuumForMess();
    },
    [cards, effectiveReducedMotion, mobilePreview, showVacuumForMess, spawn],
  );

  const handleVacuumClean = useCallback(() => {
    if (items.length === 0) return;
    if (vacuumState === "hidden") {
      showVacuumForMess();
    }
    startClean();
  }, [items.length, showVacuumForMess, startClean, vacuumState]);

  const activeCard =
    cards.find((c) => c.skill.id === activeSkillId) ?? cards[0];

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 text-[#14110F] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] space-y-8">
        <header className="space-y-4 border-b-2 border-[#14110F] pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FF6A13] px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#14110F] shadow-[0_3px_0_#14110F]">
              Dev Only
            </span>
            <span className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3.5 py-1 font-mono text-xs font-medium text-[#14110F] shadow-[0_3px_0_#14110F]">
              Burst v2 · {cards.length} Packs
            </span>
            <button
              type="button"
              onClick={() => setTabFilter("all")}
              className={[
                "inline-flex items-center rounded-full border-2 border-[#14110F] px-3.5 py-1 font-mono text-xs font-semibold shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2",
                tabFilter === "all"
                  ? "bg-[#14110F] text-[#FFFDF8]"
                  : "bg-[#FFFDF8] text-[#14110F]",
              ].join(" ")}
            >
              All ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => setTabFilter("skills")}
              className={[
                "inline-flex items-center rounded-full border-2 border-[#14110F] px-3.5 py-1 font-mono text-xs font-semibold shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2",
                tabFilter === "skills"
                  ? "bg-[#14110F] text-[#FFFDF8]"
                  : "bg-[#FFFDF8] text-[#14110F]",
              ].join(" ")}
            >
              {SKILLS_COPY.tabs[0].label} ({skillGroupCards.length})
            </button>
            <button
              type="button"
              onClick={() => setTabFilter("apps")}
              className={[
                "inline-flex items-center rounded-full border-2 border-[#14110F] px-3.5 py-1 font-mono text-xs font-semibold shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2",
                tabFilter === "apps"
                  ? "bg-[#14110F] text-[#FFFDF8]"
                  : "bg-[#FFFDF8] text-[#14110F]",
              ].join(" ")}
            >
              {SKILLS_COPY.tabs[1].label} ({appGroupCards.length})
            </button>
          </div>

          <div>
            <h1 className="font-display text-4xl tracking-tight text-[#14110F] sm:text-5xl">
              Burst v2 QA &amp; Pack Preview
            </h1>
            <p className="mt-2 max-w-3xl font-sans text-sm text-[#14110F]/75 sm:text-base">
              Inspecting all {cards.length} themed burst packs from{" "}
              <code className="font-mono">data/burstPacks.ts</code>, tones from{" "}
              <code className="font-mono">getBurstTones()</code>, logos via{" "}
              <code className="font-mono">resolveSkillLogo()</code>, and glyphs via{" "}
              <code className="font-mono">&lt;BurstGlyph /&gt;</code> powered live by{" "}
              <code className="font-mono">useMess()</code> +{" "}
              <code className="font-mono">&lt;BurstLayer /&gt;</code>.
            </p>
          </div>
        </header>

        {/* Sticky Top Burst Playground */}
        <section
          aria-label="Burst Playground"
          className="sticky top-3 z-30 rounded-2xl border-2 border-[#14110F] bg-[#FAF7F2] p-3.5 shadow-[0_4px_0_#14110F]"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-lg tracking-tight text-[#14110F]">
                Burst Playground
              </span>

              {activeCard && (
                <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3 py-1">
                  <LogoChip
                    src={activeCard.logoSrc}
                    fallback={activeCard.skill.glyph}
                    size={22}
                  />
                  <span className="font-mono text-xs font-bold text-[#14110F]">
                    {activeCard.skill.name}
                  </span>
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-[#14110F]"
                    style={{ backgroundColor: activeCard.tones.base }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] text-[#14110F]/70">
                    {activeCard.tones.base}
                  </span>
                </div>
              )}

              <span className="rounded-full border border-[#D8D0C4] bg-[#FFFDF8] px-2.5 py-1 font-mono text-[11px] text-[#14110F]/80">
                Items: <strong>{items.length}</strong>/{itemCap}
              </span>

              {lastBurstStats && (
                <span className="hidden rounded-full border border-[#D8D0C4] bg-[#FFFDF8] px-2.5 py-1 font-mono text-[11px] text-[#14110F]/75 sm:inline-flex">
                  {lastBurstStats.pills} pills + {lastBurstStats.glyphs} glyphs +{" "}
                  {lastBurstStats.logos} logos
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobilePreview((prev) => !prev)}
                aria-pressed={mobilePreview}
                className={[
                  "rounded-full border-2 border-[#14110F] px-3 py-1 font-mono text-xs font-semibold shadow-[0_3px_0_#14110F] focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2",
                  mobilePreview
                    ? "bg-[#9DB1C3] text-[#14110F]"
                    : "bg-[#FFFDF8] text-[#14110F]",
                ].join(" ")}
              >
                {mobilePreview ? "Mobile (14)" : "Desktop (23)"}
              </button>

              <button
                type="button"
                onClick={() => setSimulateReducedMotion((prev) => !prev)}
                aria-pressed={simulateReducedMotion}
                className={[
                  "rounded-full border-2 border-[#14110F] px-3 py-1 font-mono text-xs font-semibold shadow-[0_3px_0_#14110F] focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2",
                  effectiveReducedMotion
                    ? "bg-[#E0B25A] text-[#14110F]"
                    : "bg-[#FFFDF8] text-[#14110F]",
                ].join(" ")}
              >
                Reduced Motion: {effectiveReducedMotion ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => fireBurst(activeSkillId)}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#14110F] bg-[#FF6A13] px-3.5 py-1 font-mono text-xs font-bold text-[#14110F] shadow-[0_3px_0_#14110F] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2"
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Fire Active
              </button>

              <button
                type="button"
                onClick={handleVacuumClean}
                disabled={items.length === 0 || vacuumState === "cleaning"}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#14110F] bg-[#A9B8A0] px-3 py-1 font-mono text-xs font-semibold text-[#14110F] shadow-[0_3px_0_#14110F] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2"
              >
                <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                Vacuum
              </button>

              <button
                type="button"
                onClick={clear}
                disabled={items.length === 0 && rings.length === 0}
                aria-label="Clear burst preview canvas"
                className="inline-flex items-center gap-1 rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3 py-1 font-mono text-xs font-semibold text-[#14110F] shadow-[0_3px_0_#14110F] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          <div
            className={[
              "mx-auto transition-[max-width] duration-200",
              mobilePreview ? "max-w-[390px]" : "w-full",
            ].join(" ")}
          >
            <div
              ref={canvasRef}
              role="region"
              aria-label="Burst Playground canvas — click anywhere to fire active pack"
              tabIndex={0}
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                fireBurst(activeSkillId, {
                  x: Math.round(event.clientX - rect.left),
                  y: Math.round(event.clientY - rect.top),
                });
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  fireBurst(activeSkillId);
                }
              }}
              className="relative h-[300px] w-full cursor-crosshair overflow-hidden rounded-2xl border-2 border-[#14110F] bg-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2 sm:h-[360px]"
            >
              <div className="pointer-events-none absolute left-3 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C4] bg-[#FAF7F2]/95 px-2.5 py-1 font-mono text-[10px] text-[#14110F]/75">
                <Sparkles className="h-3 w-3 text-[#FF6A13]" aria-hidden="true" />
                Click canvas or any card&apos;s Fire button
              </div>

              {effectiveReducedMotion && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center">
                  <p className="rounded-xl border-2 border-[#14110F] bg-[#FAF7F2] px-4 py-2 font-mono text-xs text-[#14110F]">
                    Reduced motion active — Burst v2 flight, rings, and vacuum are disabled.
                  </p>
                </div>
              )}

              <BurstLayer
                rings={effectiveReducedMotion ? [] : rings}
                items={effectiveReducedMotion ? [] : items}
                registerItemElement={registerItemElement}
                reducedMotion={effectiveReducedMotion}
              />

              <Vacuum
                state={vacuumState}
                x={vacuumX}
                y={vacuumY}
                wheelSpinDeg={wheelSpinDeg}
                bubbleText={bubbleText}
                showBubble={showBubble}
                reducedMotion={effectiveReducedMotion}
                onClean={handleVacuumClean}
              />
            </div>
          </div>
        </section>

        {/* All 24 Skill & App Pack Cards grouped by Skills and Apps */}
        <div className="space-y-10">
          {visibleGroups.map((group) => (
            <section
              key={group.id}
              aria-label={group.title}
              className="space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#D8D0C4] pb-2">
                <h2 className="font-display text-2xl tracking-tight text-[#14110F]">
                  {group.title}
                </h2>
                <span className="font-mono text-xs text-[#14110F]/70">
                  {group.items.length} packs
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {group.items.map(
                  ({
                    skill,
                    logoSrc,
                    brandHex,
                    pack,
                    tones,
                    overLimitPills,
                  }) => {
                    const isSelected = activeSkillId === skill.id;
                    return (
                      <article
                        key={skill.id}
                        className={[
                          "flex flex-col justify-between rounded-2xl border-2 border-[#14110F] bg-[#FFFDF8] p-4 shadow-[0_3px_0_#14110F] transition-colors",
                          isSelected
                            ? "ring-2 ring-[#FF6A13] ring-offset-2 ring-offset-[#FAF7F2]"
                            : "",
                        ].join(" ")}
                      >
                        <div className="space-y-4">
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <LogoChip
                                src={logoSrc}
                                fallback={skill.glyph}
                                size={38}
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h3 className="truncate font-sans text-base font-bold text-[#14110F]">
                                    {skill.name}
                                  </h3>
                                  <span className="rounded-full border border-[#14110F] bg-[#E9E3DA] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#14110F]">
                                    {skill.tab}
                                  </span>
                                </div>
                                <p className="mt-0.5 font-mono text-[11px] text-[#14110F]/70">
                                  id:{" "}
                                  <span className="font-semibold text-[#14110F]">
                                    {skill.id}
                                  </span>{" "}
                                  · brandHex:{" "}
                                  <span className="font-semibold text-[#14110F]">
                                    {brandHex ?? "— (fallback)"}
                                  </span>
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => fireBurst(skill.id, undefined, true)}
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#14110F] bg-[#FF6A13] px-3 py-1 font-mono text-xs font-bold text-[#14110F] shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2"
                            >
                              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                              Fire
                            </button>
                          </div>

                          {/* Tone Swatches: Solid + Ink + Cream */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#14110F]/60">
                              <span>getBurstTones(&quot;{skill.id}&quot;)</span>
                              <span>
                                base {tones.base}
                                {pack.palette ? " · custom palette" : ""}
                                {pack.arrowShare !== undefined
                                  ? ` · arrow ${pack.arrowShare}`
                                  : ""}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {tones.solidSwatches.map((swatch, idx) => (
                                <span
                                  key={`${swatch.tone}-${idx}`}
                                  className="inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: swatch.tone,
                                    color: swatch.textColor,
                                    borderBottom: swatch.borderBottom,
                                  }}
                                  title={`Solid tone ${swatch.tone} (text ${swatch.textColor})`}
                                >
                                  {swatch.tone}
                                </span>
                              ))}
                              <span
                                className="inline-flex items-center rounded-full border-[1.5px] border-[#2A2A2A] px-2.5 py-1 font-mono text-[10px] font-semibold"
                                style={{
                                  backgroundColor: tones.ink,
                                  color: tones.inkTextColor,
                                }}
                                title="Ink anchor"
                              >
                                ink {tones.ink}
                              </span>
                              <span
                                className="inline-flex items-center rounded-full border-[1.5px] border-[#14110F] px-2.5 py-1 font-mono text-[10px] font-semibold"
                                style={{
                                  backgroundColor: tones.cream,
                                  color: outlineTextColor(tones.base),
                                }}
                                title="Cream outline anchor"
                              >
                                cream {tones.cream}
                              </span>
                            </div>
                          </div>

                          {/* Pill Words */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#14110F]/60">
                              <span>Pills ({pack.pills.length})</span>
                              {overLimitPills.length > 0 && (
                                <span className="rounded bg-[#E0B25A] px-1.5 py-0.5 text-[#14110F]">
                                  {overLimitPills.length} &gt; 14ch
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {pack.pills.map((word) => (
                                <span
                                  key={word}
                                  className={[
                                    "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px]",
                                    word.length > 14
                                      ? "border-[#C9795A] bg-[#C9795A]/20 text-[#14110F]"
                                      : "border-[#D8D0C4] bg-[#FAF7F2] text-[#14110F]",
                                  ].join(" ")}
                                >
                                  {word}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Glyphs */}
                          <div className="space-y-1.5 border-t border-[#D8D0C4] pt-3">
                            <div className="font-mono text-[10px] uppercase tracking-wider text-[#14110F]/60">
                              Glyphs ({pack.glyphs.length})
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {pack.glyphs.map((glyphName) => (
                                <div
                                  key={glyphName}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0C4] bg-[#FAF7F2] px-2 py-1"
                                >
                                  <BurstGlyph
                                    name={glyphName}
                                    size={20}
                                    color={tones.base}
                                    accent={
                                      tones.solid[1] &&
                                      tones.solid[1] !== tones.base
                                        ? tones.solid[1]
                                        : undefined
                                    }
                                    outline={tones.isLightBrand}
                                  />
                                  <span className="font-mono text-[10px] text-[#14110F]/80">
                                    {glyphName}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  },
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
