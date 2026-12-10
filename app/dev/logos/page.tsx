import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  Binary,
  CheckCircle2,
  Code2,
  Network,
  Webhook,
} from "lucide-react";
import { SKILLS_COPY, skills } from "@/data/skills";
import type { SkillLucideFallback } from "@/data/skillLogoMap";
import { resolveSkillColorHex } from "@/lib/skillColors";
import { LOGO_STYLE, type LogoStyle } from "@/lib/skillLogoConfig";
import { resolveSkillLogo, type ResolvedSkillLogo } from "@/lib/skillLogos";
import type { SkillItem, SkillTileTone } from "@/types/skills";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dev Skill Logos Preview",
  robots: { index: false, follow: false },
};

interface VariantSpec {
  key: string;
  label: string;
  style: LogoStyle;
  tone: SkillTileTone;
}

const VARIANT_SPECS: readonly VariantSpec[] = [
  { key: "brand-cream", label: "Cream + Brand", style: "brand", tone: "cream" },
  { key: "brand-ink", label: "Ink + Brand", style: "brand", tone: "ink" },
  { key: "mono-cream", label: "Cream + Mono", style: "mono", tone: "cream" },
  { key: "mono-ink", label: "Ink + Mono", style: "mono", tone: "ink" },
] as const;

const LUCIDE_FALLBACK_ICONS: Record<
  SkillLucideFallback,
  typeof Network
> = {
  Network,
  Binary,
  Webhook,
  Code2,
};

interface VariantPreview {
  spec: VariantSpec;
  resolved: ResolvedSkillLogo;
  existsOnDisk: boolean;
}

interface SkillAuditRow {
  skill: SkillItem;
  currentTone: SkillTileTone;
  paletteHex: string;
  brandHex: string | null;
  license: string | null;
  primarySrc: string | null;
  fallbackIcon: SkillLucideFallback | null;
  isLucideFallback: boolean;
  previews: VariantPreview[];
  warningLevel: "none" | "amber" | "red";
  warningMessage: string | null;
}

function publicAssetExists(src: string | null): boolean {
  if (!src || !src.startsWith("/")) {
    return false;
  }
  const publicRoot = path.resolve(process.cwd(), "public");
  const relativePath = src.replace(/^\/+/, "");
  const resolvedPath = path.resolve(publicRoot, relativePath);
  if (!resolvedPath.startsWith(publicRoot + path.sep)) {
    return false;
  }
  return fs.existsSync(resolvedPath);
}

function normalizeBrandHex(brandHex: string | null): string | null {
  if (!brandHex) return null;
  const trimmed = brandHex.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

function buildSkillAuditRow(skill: SkillItem): SkillAuditRow {
  const currentTone: SkillTileTone = skill.tileTone ?? "cream";
  const paletteHex = resolveSkillColorHex(skill);

  const previews: VariantPreview[] = VARIANT_SPECS.map((spec) => {
    const resolved = resolveSkillLogo(skill.id, spec.style, spec.tone);
    const existsOnDisk = publicAssetExists(resolved.src);
    return { spec, resolved, existsOnDisk };
  });

  const primaryResolved = resolveSkillLogo(skill.id, "brand", currentTone);
  const fallbackIcon = primaryResolved.fallbackIcon;
  const isLucideFallback = fallbackIcon !== null;

  const brandHex = normalizeBrandHex(primaryResolved.brandHex);
  const license = primaryResolved.license;
  const primarySrc = primaryResolved.src;

  const missingSrcCount = previews.filter((p) => !p.resolved.src).length;
  const missingDiskCount = previews.filter(
    (p) => Boolean(p.resolved.src) && !p.existsOnDisk,
  ).length;

  let warningLevel: "none" | "amber" | "red" = "none";
  let warningMessage: string | null = null;

  if (!isLucideFallback) {
    if (!primarySrc) {
      warningLevel = "red";
      warningMessage = "Missing logo src (not generated)";
    } else if (!publicAssetExists(primarySrc)) {
      warningLevel = "red";
      warningMessage = "Logo file missing on disk in public/";
    } else if (missingSrcCount > 0 || missingDiskCount > 0) {
      warningLevel = "amber";
      warningMessage =
        missingDiskCount > 0
          ? `${missingDiskCount} variant file(s) missing in public/`
          : `${missingSrcCount} variant src missing`;
    }
  }

  return {
    skill,
    currentTone,
    paletteHex,
    brandHex,
    license,
    primarySrc,
    fallbackIcon,
    isLucideFallback,
    previews,
    warningLevel,
    warningMessage,
  };
}

function renderFallbackIcon(
  iconName: SkillLucideFallback,
  tone: SkillTileTone,
) {
  const Icon = LUCIDE_FALLBACK_ICONS[iconName] ?? Network;
  const colorClass = tone === "ink" ? "text-[#FFFDF8]" : "text-[#14110F]";
  return <Icon className={`h-8 w-8 ${colorClass}`} strokeWidth={2} aria-hidden="true" />;
}

export default function DevLogosPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const rows = skills.map(buildSkillAuditRow);
  const skillsTabRows = rows.filter((row) => row.skill.tab === "skills");
  const appsTabRows = rows.filter((row) => row.skill.tab === "apps");

  const totalCount = rows.length;
  const fallbackCount = rows.filter((row) => row.isLucideFallback).length;
  const warningCount = rows.filter((row) => row.warningLevel !== "none").length;
  const readySvgCount = rows.filter(
    (row) => !row.isLucideFallback && row.warningLevel === "none",
  ).length;

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 text-[#14110F] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl space-y-10">
        <header className="space-y-4 border-b-2 border-[#14110F] pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FF6A13] px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#14110F] shadow-[0_3px_0_#14110F]">
              Dev Only
            </span>
            <span className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3.5 py-1 font-mono text-xs font-medium text-[#14110F] shadow-[0_3px_0_#14110F]">
              Active LOGO_STYLE: {LOGO_STYLE}
            </span>
            <a
              href="#tab-skills"
              className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3.5 py-1 font-mono text-xs font-medium text-[#14110F] shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2"
            >
              Skills ({skillsTabRows.length})
            </a>
            <a
              href="#tab-apps"
              className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3.5 py-1 font-mono text-xs font-medium text-[#14110F] shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2"
            >
              Apps ({appsTabRows.length})
            </a>
          </div>

          <div>
            <h1 className="font-display text-4xl tracking-tight text-[#14110F] sm:text-5xl">
              Skill Logos QA Matrix
            </h1>
            <p className="mt-2 max-w-3xl font-sans text-sm text-[#14110F]/75 sm:text-base">
              Previewing all {totalCount} skills across Cream/Ink tiles and Brand/Mono
              SVG variants resolved via <code className="font-mono">resolveSkillLogo()</code>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border-2 border-[#14110F] bg-[#FFFDF8] p-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#14110F]/60">
                Total Skills
              </div>
              <div className="mt-1 font-display text-2xl">{totalCount}</div>
            </div>
            <div className="rounded-xl border-2 border-[#14110F] bg-[#FFFDF8] p-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#14110F]/60">
                SVG Ready
              </div>
              <div className="mt-1 font-display text-2xl text-[#14110F]">
                {readySvgCount}
              </div>
            </div>
            <div className="rounded-xl border-2 border-[#14110F] bg-[#FFFDF8] p-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#14110F]/60">
                Lucide Fallback
              </div>
              <div className="mt-1 font-display text-2xl text-[#14110F]">
                {fallbackCount}
              </div>
            </div>
            <div
              className={[
                "rounded-xl border-2 border-[#14110F] p-3",
                warningCount > 0 ? "bg-[#E0B25A]/45" : "bg-[#A9B8A0]/45",
              ].join(" ")}
            >
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#14110F]/75">
                Missing / Warnings
              </div>
              <div className="mt-1 font-display text-2xl">{warningCount}</div>
            </div>
          </div>
        </header>

        {[
          {
            id: "tab-skills",
            title: `${SKILLS_COPY.tabs[0].label} Tab`,
            items: skillsTabRows,
          },
          {
            id: "tab-apps",
            title: `${SKILLS_COPY.tabs[1].label} Tab`,
            items: appsTabRows,
          },
        ].map((group) => (
          <section key={group.id} id={group.id} className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#D8D0C4] pb-2">
              <h2 className="font-display text-2xl tracking-tight text-[#14110F]">
                {group.title}
              </h2>
              <span className="font-mono text-xs text-[#14110F]/70">
                {group.items.length} skills
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {group.items.map((row) => {
                const { skill } = row;
                return (
                  <article
                    key={skill.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#14110F] bg-[#FFFDF8] p-4 shadow-[0_3px_0_#14110F]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-sm border border-[#14110F]"
                              style={{ backgroundColor: row.paletteHex }}
                              title={`Skill color token: ${skill.color} (${row.paletteHex})`}
                            />
                            <h3 className="truncate font-sans text-base font-bold text-[#14110F]">
                              {skill.name}
                            </h3>
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-[#14110F]/70">
                            id: <span className="font-semibold text-[#14110F]">{skill.id}</span> ·{" "}
                            {skill.category}
                          </p>
                        </div>

                        {row.warningLevel === "red" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#14110F] bg-[#C9795A] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#14110F]">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Missing
                          </span>
                        ) : row.warningLevel === "amber" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#14110F] bg-[#E0B25A] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#14110F]">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Partial
                          </span>
                        ) : row.isLucideFallback ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#14110F] bg-[#9DB1C3] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#14110F]">
                            Lucide: {row.fallbackIcon}
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#14110F] bg-[#A9B8A0] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#14110F]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            OK
                          </span>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#D8D0C4] bg-[#E9E3DA]/55 p-2.5 sm:grid-cols-4">
                        {row.previews.map(({ spec, resolved, existsOnDisk }) => {
                          const isInk = spec.tone === "ink";
                          const tileBgClass = isInk
                            ? "bg-[#14110F] border-[#14110F]"
                            : "bg-[#FFFDF8] border-[#14110F]";
                          const showImg =
                            !row.isLucideFallback &&
                            Boolean(resolved.src) &&
                            existsOnDisk;

                          return (
                            <div key={spec.key} className="flex flex-col items-center gap-1.5">
                              <div
                                className={[
                                  "relative flex h-16 w-16 items-center justify-center rounded-[16px] border-2",
                                  tileBgClass,
                                ].join(" ")}
                              >
                                {row.isLucideFallback && row.fallbackIcon ? (
                                  renderFallbackIcon(row.fallbackIcon, spec.tone)
                                ) : showImg && resolved.src ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={resolved.src}
                                    alt={`${skill.name} — ${spec.label}`}
                                    width={34}
                                    height={34}
                                    draggable={false}
                                    className="h-[34px] w-[34px] object-contain select-none"
                                  />
                                ) : (
                                  <span
                                    className={[
                                      "font-mono text-xs font-bold",
                                      isInk ? "text-[#FFFDF8]/75" : "text-[#14110F]/75",
                                    ].join(" ")}
                                  >
                                    {skill.glyph}
                                  </span>
                                )}
                              </div>
                              <span className="text-center font-mono text-[10px] leading-tight text-[#14110F]/80">
                                {spec.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {row.warningMessage ? (
                        <div
                          role="alert"
                          className={[
                            "mt-3 flex items-center gap-2 rounded-lg border border-[#14110F] px-2.5 py-1.5 font-mono text-xs font-medium text-[#14110F]",
                            row.warningLevel === "red"
                              ? "bg-[#C9795A]/45"
                              : "bg-[#E0B25A]/55",
                          ].join(" ")}
                        >
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{row.warningMessage}</span>
                        </div>
                      ) : null}
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[#D8D0C4] pt-3 font-mono text-[11px]">
                      <div>
                        <dt className="text-[#14110F]/55">tileTone</dt>
                        <dd className="font-semibold text-[#14110F]">
                          {row.currentTone}
                          {skill.tileTone ? "" : " (default)"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#14110F]/55">brandHex</dt>
                        <dd className="flex items-center gap-1.5 font-semibold text-[#14110F]">
                          {row.brandHex ? (
                            <>
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-xs border border-[#14110F]"
                                style={{ backgroundColor: row.brandHex }}
                                aria-hidden="true"
                              />
                              <span>{row.brandHex}</span>
                            </>
                          ) : (
                            <span className="text-[#14110F]/50">—</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#14110F]/55">license</dt>
                        <dd className="truncate font-semibold text-[#14110F]">
                          {row.license ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#14110F]/55">variants</dt>
                        <dd className="truncate font-semibold text-[#14110F]">
                          {row.previews[0]?.resolved.variants.length
                            ? row.previews[0].resolved.variants.join(", ")
                            : row.isLucideFallback
                              ? "lucide"
                              : "none"}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[#14110F]/55">src</dt>
                        <dd className="truncate font-semibold text-[#14110F]">
                          {row.primarySrc ?? (row.isLucideFallback ? `lucide:${row.fallbackIcon}` : "null")}
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
