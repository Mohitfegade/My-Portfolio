"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowUpRight, FileText, Mail } from "lucide-react";
import { useOptionalBook } from "@/components/book/useFlipController";
import { c } from "@/lib/story/stageUnits";
import type { SpreadId } from "@/lib/story/types";

/**
 * Compatibility helper retained for spread-side conditional ornaments.
 */
export function ActiveSpreadEdgeSticker({
  spreadId,
  children,
}: {
  spreadId: SpreadId;
  children: ReactNode;
}) {
  const book = useOptionalBook();
  const show = book === null || book.isMobile || book.activeSpreadId === spreadId;
  if (!show) return null;
  return <>{children}</>;
}

/**
 * Strip `[DRAFT]` prefixes from editorial strings inside the passport book.
 */
export function cleanEditorialCopy(raw: string): string {
  return raw.replace(/^\[DRAFT\]\s*/i, "").trim();
}

/**
 * Interactive taped Polaroid portrait matching the uploaded blueprint:
 * subtle tilt straightens and zooms smoothly on hover/click, toggling a bottom caption note.
 */
export function PassportPortraitFrame({
  src,
  fallbackSrc,
  alt,
  caption = "MOHIT · PUNE, IN",
  widthC = 2.74,
  centered = true,
}: {
  src: string;
  fallbackSrc: string;
  alt: string;
  caption?: string;
  widthC?: number;
  centered?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [inspected, setInspected] = useState(false);
  const resolvedSrc = failed || !src ? fallbackSrc : src;

  return (
    <button
      type="button"
      data-no-flip="true"
      aria-pressed={inspected}
      aria-label={`Inspect portrait photo: ${alt}`}
      onClick={() => setInspected((prev) => !prev)}
      className={`group relative block shrink-0 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#275CB5] ${
        centered ? "mx-auto" : ""
      }`}
      style={{
        width: c(widthC),
        transform: inspected
          ? "rotate(0deg) scale(1.04)"
          : "rotate(-1.2deg) scale(1)",
        transition: "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* White Polaroid Cardstock */}
      <div
        className="relative w-full border border-[#14110F]/14 bg-[#FFFDF8] shadow-[0_4px_8px_rgba(20,17,15,0.15)]"
        style={{
          padding: `${c(0.14)} ${c(0.14)} ${c(0.38)}`,
          borderRadius: c(0.05),
        }}
      >
        <div
          className="relative aspect-[4/4.05] w-full overflow-hidden border border-[#14110F]/10"
          style={{
            background:
              "linear-gradient(135deg, #275CB5 0%, #58B4E3 50%, #99DA72 100%)",
          }}
        >
          <Image
            src={resolvedSrc}
            alt={alt}
            fill
            sizes="(max-width: 768px) 180px, 220px"
            loading="eager"
            decoding="async"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
            onError={() => {
              if (!failed) setFailed(true);
            }}
          />
        </div>

        {/* Bottom Polaroid chin caption on inspect */}
        <p
          className={`pointer-events-none absolute inset-x-0 text-center font-hand transition-opacity duration-200 ${
            inspected ? "opacity-90" : "opacity-0 group-hover:opacity-65"
          }`}
          style={{
            bottom: c(0.07),
            fontSize: c(0.19),
            lineHeight: 1,
            color: "#14110F",
          }}
        >
          {caption}
        </p>
      </div>

      {/* 4 semi-translucent cream masking tape strips across polaroid corners */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bg-[#E7DEC8]/85 shadow-[0_1px_2px_rgba(20,17,15,0.12)]"
        style={{
          top: c(-0.08),
          left: c(-0.18),
          width: c(0.68),
          height: c(0.22),
          transform: "rotate(-36deg)",
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bg-[#E7DEC8]/85 shadow-[0_1px_2px_rgba(20,17,15,0.12)]"
        style={{
          top: c(-0.08),
          right: c(-0.18),
          width: c(0.68),
          height: c(0.22),
          transform: "rotate(36deg)",
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bg-[#E7DEC8]/85 shadow-[0_1px_2px_rgba(20,17,15,0.12)]"
        style={{
          bottom: c(-0.08),
          left: c(-0.18),
          width: c(0.68),
          height: c(0.22),
          transform: "rotate(36deg)",
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bg-[#E7DEC8]/85 shadow-[0_1px_2px_rgba(20,17,15,0.12)]"
        style={{
          bottom: c(-0.08),
          right: c(-0.18),
          width: c(0.68),
          height: c(0.22),
          transform: "rotate(-36deg)",
        }}
      />
    </button>
  );
}

export interface AboutQuickLinkItem {
  id: "resume" | "github" | "linkedin" | "email";
  label: string;
  subtitle?: string;
  href: string;
  external?: boolean;
}

const QUICK_LINK_THEME: Record<
  AboutQuickLinkItem["id"],
  { bg: string; hoverBg: string; ring: string }
> = {
  resume: {
    bg: "#FF6A13",
    hoverBg: "#F25C05",
    ring: "#FF6A13",
  },
  github: {
    bg: "#14110F",
    hoverBg: "#27221E",
    ring: "#14110F",
  },
  linkedin: {
    bg: "#1275B1",
    hoverBg: "#0D6399",
    ring: "#1275B1",
  },
  email: {
    bg: "#EA5242",
    hoverBg: "#D94333",
    ring: "#EA5242",
  },
};

function QuickLinkIcon({ id }: { id: AboutQuickLinkItem["id"] }) {
  if (id === "resume") {
    return (
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-md bg-white/95 text-[#FF6A13]"
        style={{ width: c(0.32), height: c(0.32) }}
      >
        <FileText style={{ width: c(0.19), height: c(0.19) }} strokeWidth={2.3} />
      </span>
    );
  }
  if (id === "github") {
    return (
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-full bg-white text-[#14110F]"
        style={{ width: c(0.32), height: c(0.32) }}
      >
        <svg viewBox="0 0 24 24" style={{ width: c(0.21), height: c(0.21) }} fill="currentColor">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
        </svg>
      </span>
    );
  }
  if (id === "linkedin") {
    return (
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-md bg-white font-sans font-black leading-none text-[#1275B1]"
        style={{ width: c(0.32), height: c(0.32), fontSize: c(0.17) }}
      >
        in
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-md bg-white text-[#EA5242]"
      style={{ width: c(0.32), height: c(0.32) }}
    >
      <Mail style={{ width: c(0.19), height: c(0.19) }} strokeWidth={2.3} />
    </span>
  );
}

/**
 * Stacked 4 colorful pill CTAs beside the Polaroid (RESUME, GITHUB, LINKEDIN, EMAIL).
 */
export function AboutQuickLinks({
  links,
}: {
  links: readonly AboutQuickLinkItem[];
}) {
  return (
    <div
      className="flex min-w-0 flex-1 flex-col justify-center"
      style={{ gap: c(0.105) }}
    >
      {links.map((item) => {
        const theme = QUICK_LINK_THEME[item.id];
        return (
          <a
            key={item.id}
            href={item.href}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noopener noreferrer" : undefined}
            data-no-flip="true"
            className="group flex min-w-0 items-center rounded-xl text-[#FFFDF8] shadow-[0_3px_6px_rgba(20,17,15,0.14)] transition-transform duration-150 hover:translate-x-0.5 hover:scale-[1.015] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
            style={{
              backgroundColor: theme.bg,
              padding: `${c(0.1)} ${c(0.14)}`,
              gap: c(0.13),
              borderRadius: c(0.14),
            }}
          >
            <QuickLinkIcon id={item.id} />
            <div className="min-w-0 flex-1 leading-none">
              <div className="flex items-center" style={{ gap: c(0.06) }}>
                <span
                  className="font-display tracking-[0.03em] text-[#FFFDF8]"
                  style={{ fontSize: c(0.24), lineHeight: 0.96 }}
                >
                  {item.label}
                </span>
                {item.id === "resume" ? (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{ width: c(0.19), height: c(0.19) }}
                  />
                ) : null}
              </div>
              {item.subtitle ? (
                <p
                  className="truncate font-mono text-[#FFFDF8]/88"
                  style={{
                    fontSize: c(0.102),
                    lineHeight: 1.15,
                    marginTop: c(0.02),
                  }}
                >
                  {item.subtitle}
                </p>
              ) : null}
            </div>
          </a>
        );
      })}
    </div>
  );
}

const STACK_PILLS = [
  { id: "react", label: "REACT", bg: "#2B9EE6", fg: "#FFFDF8" },
  { id: "fullstack", label: "FULL-STACK", bg: "#EA5242", fg: "#FFFDF8" },
  { id: "nodejs", label: "NODE.JS", bg: "#F48A30", fg: "#FFFDF8" },
  { id: "python", label: "PYTHON", bg: "#98CD46", fg: "#14110F" },
] as const;

/**
 * Interactive white spec table on Left Page bottom matching the reference card.
 */
export function AboutSpecCard({
  roleText,
  availabilityText,
  communitiesText,
  originText,
  missionText,
}: {
  roleText: string;
  availabilityText?: string;
  communitiesText?: string;
  originText: string;
  missionText: string;
}) {
  const [activeStack, setActiveStack] = useState<string | null>(null);

  const handleStackClick = (pillId: string) => {
    setActiveStack((prev) => (prev === pillId ? null : pillId));
    const skillsEl = document.getElementById("skills");
    if (skillsEl && activeStack === pillId) {
      skillsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div
      className="w-full rounded-2xl border border-[#14110F]/12 bg-[#FAF8F2]/96 shadow-[0_6px_14px_rgba(20,17,15,0.09)]"
      style={{ padding: `${c(0.16)} ${c(0.2)} ${c(0.15)}` }}
    >
      <dl className="flex flex-col" style={{ gap: c(0.072) }}>
        <div className="flex items-baseline" style={{ gap: c(0.12) }}>
          <dt
            className="w-[29%] shrink-0 font-mono font-bold uppercase text-[#14110F]/68"
            style={{ fontSize: c(0.115), letterSpacing: "0.06em" }}
          >
            • ROLE
          </dt>
          <dd
            className="min-w-0 flex-1 font-sans font-medium text-[#14110F]"
            style={{ fontSize: c(0.145), lineHeight: 1.24 }}
          >
            {roleText}
          </dd>
        </div>

        {availabilityText ? (
          <div className="flex items-baseline" style={{ gap: c(0.12) }}>
            <dt
              className="w-[29%] shrink-0 font-mono font-bold uppercase text-[#14110F]/68"
              style={{ fontSize: c(0.115), letterSpacing: "0.06em" }}
            >
              • AVAILABILITY
            </dt>
            <dd
              className="min-w-0 flex-1 font-sans font-medium text-[#14110F]"
              style={{ fontSize: c(0.145), lineHeight: 1.24 }}
            >
              {availabilityText}
            </dd>
          </div>
        ) : null}

        {communitiesText ? (
          <div className="flex items-baseline" style={{ gap: c(0.12) }}>
            <dt
              className="w-[29%] shrink-0 font-mono font-bold uppercase text-[#14110F]/68"
              style={{ fontSize: c(0.115), letterSpacing: "0.06em" }}
            >
              • COMMUNITIES
            </dt>
            <dd
              className="min-w-0 flex-1 font-sans font-medium text-[#14110F]"
              style={{ fontSize: c(0.14), lineHeight: 1.24 }}
            >
              {communitiesText}
            </dd>
          </div>
        ) : null}

        <div className="flex items-baseline" style={{ gap: c(0.12) }}>
          <dt
            className="w-[29%] shrink-0 font-mono font-bold uppercase text-[#14110F]/68"
            style={{ fontSize: c(0.115), letterSpacing: "0.06em" }}
          >
            • ORIGIN
          </dt>
          <dd
            className="min-w-0 flex-1 font-sans font-medium text-[#14110F]"
            style={{ fontSize: c(0.145), lineHeight: 1.24 }}
          >
            {originText}
          </dd>
        </div>

        <div className="flex items-baseline" style={{ gap: c(0.12) }}>
          <dt
            className="w-[29%] shrink-0 font-mono font-bold uppercase text-[#14110F]/68"
            style={{ fontSize: c(0.115), letterSpacing: "0.06em" }}
          >
            • MISSION
          </dt>
          <dd
            className="min-w-0 flex-1 font-sans text-[#14110F]/92"
            style={{ fontSize: c(0.14), lineHeight: 1.26 }}
          >
            {missionText}
          </dd>
        </div>

        <div
          className="flex items-start border-t border-[#14110F]/10"
          style={{ gap: c(0.12), paddingTop: c(0.085), marginTop: c(0.02) }}
        >
          <dt
            className="w-[29%] shrink-0 font-mono font-bold uppercase text-[#14110F]/68"
            style={{
              fontSize: c(0.112),
              letterSpacing: "0.05em",
              paddingTop: c(0.04),
            }}
          >
            • STACK &amp; TOOLS
          </dt>
          <dd className="flex min-w-0 flex-1 flex-col" style={{ gap: c(0.055) }}>
            <div className="flex flex-wrap items-center" style={{ gap: c(0.055) }}>
              {STACK_PILLS.map((pill) => {
                const selected = activeStack === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    data-no-flip="true"
                    aria-pressed={selected}
                    onClick={() => handleStackClick(pill.id)}
                    style={{
                      backgroundColor: pill.bg,
                      color: pill.fg,
                      padding: `${c(0.032)} ${c(0.105)}`,
                      fontSize: c(0.108),
                      letterSpacing: "0.05em",
                      transform: selected ? "scale(1.07)" : "scale(1)",
                      boxShadow: selected
                        ? "0 0 0 1.5px #14110F"
                        : "0 1px 2px rgba(20,17,15,0.12)",
                    }}
                    className="cursor-pointer rounded-full font-mono font-bold uppercase transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275CB5]"
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
            <div>
              <button
                type="button"
                data-no-flip="true"
                onClick={() => {
                  const skillsEl = document.getElementById("skills");
                  skillsEl?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="cursor-pointer rounded-full bg-[#ECE7DD] font-mono font-bold uppercase text-[#14110F]/90 transition-colors hover:bg-[#E2DBD0]"
                style={{
                  padding: `${c(0.03)} ${c(0.12)}`,
                  fontSize: c(0.105),
                  letterSpacing: "0.04em",
                }}
              >
                EXPRESS · MONGODB · TAILWIND · POSTMAN
              </button>
            </div>
          </dd>
        </div>
      </dl>
    </div>
  );
}

type CircleKey = "seal" | "projects" | "roles";

export interface AboutProjectCardData {
  id: string;
  name: string;
  oneLiner: string;
  stackLabel?: string;
  liveUrl?: string;
  githubUrl?: string;
}

const PROJECT_CARD_THEMES = [
  {
    num: "01",
    bg: "#FF7B26",
    doodle: "zigzag" as const,
    ctaLabel: "★ CLICK TO VIEW PROJECT ↗",
  },
  {
    num: "02",
    bg: "#2FB8F2",
    doodle: "slash" as const,
    ctaLabel: "★ CLICK TO VIEW PROJECT ↗",
  },
  {
    num: "03",
    bg: "#9FE042",
    doodle: "wave" as const,
    ctaLabel: "★ CLICK TO VIEW PROJECT ↗",
  },
] as const;

/**
 * Full interactive right-page playground matching the uploaded blueprint:
 * - Multi-color tall header ("ABOUT MOHIT / FEGADE.") + yellow comic rays + subline
 * - Tilted lined yellow sticky note ("THE VISION:") with paperclip & interactive link drawer
 * - 3 interactive circular seals/badges (blue ring, orange starburst, green circle) with click detail banner
 * - CORE VALUES / SHIPPED PROJECTS row with 3 vertical rounded cards (01, 02, 03)
 */
export function AboutRightPlayground({
  bio,
  oneLiner,
  fullName,
  route,
  roles,
  projectsCount,
  featuredProjects,
  email,
  emailIsTodo,
  linkedinUrl,
  linkedinIsTodo,
  resumeUrl,
  resumeIsTodo,
}: {
  bio: string;
  oneLiner: string;
  fullName: string;
  route: readonly string[];
  roles: readonly string[];
  projectsCount: number;
  featuredProjects: readonly AboutProjectCardData[];
  email: string;
  emailIsTodo: boolean;
  linkedinUrl: string;
  linkedinIsTodo: boolean;
  resumeUrl: string;
  resumeIsTodo: boolean;
}) {
  const book = useOptionalBook();
  const [activeCircle, setActiveCircle] = useState<CircleKey | null>(null);
  const [activeCard, setActiveCard] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);

  const navigateSpreadOrSection = (target: "projects" | "linkedin" | "youtube" | "hello") => {
    if (target === "projects") {
      document.getElementById("projects")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }
    if (book) {
      let idx = book.spreads.findIndex((s) => s.id === target);
      if (idx === -1 && target === "hello") {
        idx = book.spreads.findIndex((s) => s.id === "thankyou");
      }
      if (idx !== -1) {
        book.goTo(idx + 1);
      }
    }
  };

  const circleFeedback: Record<
    CircleKey,
    { title: string; detail: string; action?: () => void; actionLabel?: string }
  > = {
    seal: {
      title: "Origin Trail",
      detail: route.filter(Boolean).join(" → ") || "Pune, India",
    },
    projects: {
      title: `${projectsCount} Shipped Builds`,
      detail: "GrabIt · GST platform · Uplog · OmniStore",
      action: () => navigateSpreadOrSection("projects"),
      actionLabel: "Open Town ↗",
    },
    roles: {
      title: `${roles.length} Community Roles`,
      detail: roles.join(" · "),
      action: () => navigateSpreadOrSection("linkedin"),
      actionLabel: "Stories ↗",
    },
  };

  const activeFeedback = activeCircle ? circleFeedback[activeCircle] : null;
  const firstName = fullName.split(" ")[0]?.toUpperCase() || "MOHIT";
  const lastName = fullName.split(" ").slice(1).join(" ").toUpperCase() || "FEGADE";

  return (
    <div className="relative flex h-full flex-col justify-between text-[#14110F]">
      {/* 1. Multi-color playful display headline + comic rays + concise subline */}
      <div className="relative">
        <div
          className="relative flex flex-wrap items-center font-display uppercase"
          style={{
            gap: c(0.16),
            fontSize: c(0.66),
            lineHeight: 0.86,
            letterSpacing: "0.01em",
          }}
        >
          <span
            style={{
              color: "#EA5242",
              display: "inline-block",
              transform: "scaleY(1.08)",
              textShadow: `${c(0.03)} ${c(0.03)} 0 rgba(20,17,15,0.12)`,
            }}
          >
            ABOUT
          </span>
          <span
            style={{
              color: "#2FA866",
              display: "inline-block",
              transform: "scaleY(1.08)",
              textShadow: `${c(0.03)} ${c(0.03)} 0 rgba(20,17,15,0.12)`,
            }}
          >
            {firstName}
          </span>

          {/* 3 diagonal yellow comic burst rays */}
          <svg
            viewBox="0 0 36 32"
            aria-hidden="true"
            className="shrink-0 overflow-visible"
            style={{ width: c(0.4), height: c(0.36), marginLeft: c(-0.04) }}
          >
            <line
              x1="4"
              y1="10"
              x2="18"
              y2="2"
              stroke="#F4C531"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="8"
              y1="18"
              x2="27"
              y2="16"
              stroke="#F4C531"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="6"
              y1="25"
              x2="21"
              y2="30"
              stroke="#F4C531"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div
          className="font-display uppercase"
          style={{
            color: "#275CB5",
            fontSize: c(0.72),
            lineHeight: 0.9,
            marginTop: c(0.02),
            transform: "scaleY(1.08)",
            transformOrigin: "left center",
            textShadow: `${c(0.03)} ${c(0.03)} 0 rgba(244,202,58,0.48)`,
          }}
        >
          {lastName}.
        </div>

        <p
          className="max-w-[94%] font-sans font-medium text-[#14110F]/84"
          style={{
            marginTop: c(0.1),
            fontSize: c(0.195),
            lineHeight: 1.28,
          }}
        >
          {cleanEditorialCopy(oneLiner)}
        </p>
      </div>

      {/* 2. Middle Blueprint Row: Lined Sticky Note (Left) + 3 Interactive Circle Stamps (Right) */}
      <div className="relative flex items-center justify-between" style={{ gap: c(0.12) }}>
        {/* Lined yellow notepad card with metallic paperclip */}
        <button
          type="button"
          data-no-flip="true"
          aria-expanded={noteOpen}
          onClick={() => setNoteOpen((prev) => !prev)}
          className="group relative w-[60%] shrink-0 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275CB5]"
          style={{
            transform: noteOpen ? "rotate(0deg) scale(1.02)" : "rotate(-1.8deg)",
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div
            className="relative rounded-md border border-[#14110F]/15 shadow-[0_4px_8px_rgba(20,17,15,0.12)]"
            style={{
              backgroundColor: "#FAF2CC",
              backgroundImage:
                "repeating-linear-gradient(to bottom, transparent 0, transparent 14px, rgba(39,92,181,0.15) 14px, rgba(39,92,181,0.15) 15px)",
              padding: `${c(0.18)} ${c(0.18)} ${c(0.18)} ${c(0.24)}`,
            }}
          >
            {/* Perforated spiral/torn notches hint along left edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1.5 left-1 flex flex-col justify-between"
            >
              {Array.from({ length: 7 }).map((_, i) => (
                <span
                  key={i}
                  className="block rounded-full bg-[#FAF7EF] ring-1 ring-[#14110F]/12"
                  style={{ width: c(0.08), height: c(0.08) }}
                />
              ))}
            </div>

            {/* Metallic paperclip top-right */}
            <svg
              viewBox="0 0 28 46"
              aria-hidden="true"
              className="pointer-events-none absolute"
              style={{
                top: c(-0.2),
                right: c(0.28),
                width: c(0.32),
                height: c(0.52),
              }}
            >
              <path
                d="M19 10v22a6 6 0 0 1-12 0V8a4.2 4.2 0 0 1 8.4 0v21a2.4 2.4 0 0 1-4.8 0V12"
                fill="none"
                stroke="#6C6A64"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>

            <p
              className="font-mono font-bold uppercase text-[#14110F]"
              style={{ fontSize: c(0.135), letterSpacing: "0.08em" }}
            >
              THE VISION:
            </p>
            <p
              className="mt-1 font-sans text-[#14110F]/88"
              style={{ fontSize: c(0.135), lineHeight: 1.32 }}
            >
              {cleanEditorialCopy(bio)}
            </p>

            {/* Quick action row toggles cleanly inside sticky note */}
            {noteOpen ? (
              <div
                className="mt-1.5 flex flex-wrap items-center border-t border-[#14110F]/12 pt-1"
                style={{ gap: c(0.08) }}
              >
                {!linkedinIsTodo ? (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-no-flip="true"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-0.5 rounded-full bg-[#14110F] font-mono uppercase text-[#FFFDF8] hover:bg-[#275CB5]"
                    style={{ padding: `${c(0.03)} ${c(0.1)}`, fontSize: c(0.11) }}
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight style={{ width: c(0.12), height: c(0.12) }} />
                  </a>
                ) : null}
                {!emailIsTodo ? (
                  <a
                    href={`mailto:${email}`}
                    data-no-flip="true"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-0.5 rounded-full border border-[#14110F]/30 bg-white font-mono uppercase text-[#14110F] hover:border-[#EA5242]"
                    style={{ padding: `${c(0.03)} ${c(0.1)}`, fontSize: c(0.11) }}
                  >
                    <Mail style={{ width: c(0.12), height: c(0.12) }} />
                    <span>Email</span>
                  </a>
                ) : null}
                {!resumeIsTodo ? (
                  <a
                    href={resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-no-flip="true"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-0.5 rounded-full border border-[#14110F]/30 bg-white font-mono uppercase text-[#14110F]"
                    style={{ padding: `${c(0.03)} ${c(0.1)}`, fontSize: c(0.11) }}
                  >
                    <FileText style={{ width: c(0.12), height: c(0.12) }} />
                    <span>CV</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </button>

        {/* Right cluster: 3 Interactive Circular Stamps / Seals */}
        <div
          className="relative flex-1"
          style={{ height: c(2.6) }}
        >
          {/* Circle 1: Blue Double-Ring Seal (MF · PUNE) */}
          <button
            type="button"
            data-no-flip="true"
            aria-pressed={activeCircle === "seal"}
            aria-label="Inspect location seal"
            onClick={() =>
              setActiveCircle((prev) => (prev === "seal" ? null : "seal"))
            }
            className="absolute right-0 top-0 flex cursor-pointer items-center justify-center rounded-full shadow-[0_3px_6px_rgba(20,17,15,0.16)] transition-transform duration-200 hover:scale-108 hover:rotate-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275CB5]"
            style={{
              width: c(1.42),
              height: c(1.42),
              backgroundColor: "#275CB5",
              color: "#FFFDF8",
              transform:
                activeCircle === "seal"
                  ? "scale(1.08) rotate(8deg)"
                  : "rotate(-4deg)",
            }}
          >
            <div
              className="flex h-[84%] w-[84%] flex-col items-center justify-center rounded-full border-[1.5px] border-white/85 text-center"
            >
              <span
                className="font-display tracking-wide"
                style={{ fontSize: c(0.34), lineHeight: 0.92 }}
              >
                MF
              </span>
              <span
                className="mt-0.5 font-mono uppercase opacity-90"
                style={{ fontSize: c(0.095), letterSpacing: "0.08em" }}
              >
                PUNE · IN
              </span>
            </div>
          </button>

          {/* Circle 2: Orange Starburst Seal ({projectsCount} PROJECTS SHIPPED!) */}
          <button
            type="button"
            data-no-flip="true"
            aria-pressed={activeCircle === "projects"}
            aria-label={`${projectsCount} shipped projects`}
            onClick={() =>
              setActiveCircle((prev) =>
                prev === "projects" ? null : "projects",
              )
            }
            className="absolute left-0 flex cursor-pointer items-center justify-center transition-transform duration-200 hover:scale-108 hover:-rotate-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
            style={{
              top: c(0.84),
              width: c(1.44),
              height: c(1.44),
              transform:
                activeCircle === "projects"
                  ? "scale(1.08) rotate(-8deg)"
                  : "rotate(5deg)",
            }}
          >
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full overflow-visible"
            >
              <path
                d="M60 4 L71 19 L89 12 L91 31 L110 34 L102 52 L117 64 L101 76 L108 95 L89 96 L85 114 L67 104 L55 118 L45 102 L26 109 L27 90 L9 84 L19 67 L5 53 L22 44 L17 25 L36 26 L43 8 L58 17 Z"
                transform="translate(0, 3)"
                fill="rgba(20,17,15,0.14)"
              />
              <path
                d="M60 4 L71 19 L89 12 L91 31 L110 34 L102 52 L117 64 L101 76 L108 95 L89 96 L85 114 L67 104 L55 118 L45 102 L26 109 L27 90 L9 84 L19 67 L5 53 L22 44 L17 25 L36 26 L43 8 L58 17 Z"
                fill="#FF6A13"
                stroke="#FFFDF8"
                strokeWidth="2"
              />
            </svg>
            <span className="relative z-[1] flex flex-col items-center text-center text-[#FFFDF8]">
              <span
                className="font-display"
                style={{ fontSize: c(0.38), lineHeight: 0.9 }}
              >
                {projectsCount}
              </span>
              <span
                className="font-mono font-bold uppercase leading-[1.05]"
                style={{ fontSize: c(0.095) }}
              >
                PROJECTS
                <br />
                SHIPPED!
              </span>
            </span>
          </button>

          {/* Circle 3: Green Double-Ring Circle ({roles.length} ACTIVE ROLES) */}
          <button
            type="button"
            data-no-flip="true"
            aria-pressed={activeCircle === "roles"}
            aria-label={`${roles.length} active community roles`}
            onClick={() =>
              setActiveCircle((prev) => (prev === "roles" ? null : "roles"))
            }
            className="absolute right-0 bottom-0 flex cursor-pointer items-center justify-center rounded-full shadow-[0_3px_6px_rgba(20,17,15,0.16)] transition-transform duration-200 hover:scale-108 hover:rotate-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2FA866]"
            style={{
              width: c(1.28),
              height: c(1.28),
              backgroundColor: "#2FA866",
              color: "#FFFDF8",
              transform:
                activeCircle === "roles"
                  ? "scale(1.08) rotate(8deg)"
                  : "rotate(-3deg)",
            }}
          >
            <div className="flex h-[84%] w-[84%] flex-col items-center justify-center rounded-full border-[1.5px] border-white/80 text-center">
              <span
                className="font-display"
                style={{ fontSize: c(0.34), lineHeight: 0.9 }}
              >
                {roles.length}
              </span>
              <span
                className="font-mono font-bold uppercase leading-[1.08]"
                style={{ fontSize: c(0.09) }}
              >
                ACTIVE
                <br />
                ROLES
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Fixed-height slot for interactive feedback pill so project cards never shift */}
      <div
        className="flex items-center"
        style={{ minHeight: c(0.3) }}
      >
        {activeFeedback ? (
          <div
            data-no-flip="true"
            className="flex w-full items-center justify-between rounded-lg border border-[#14110F]/20 bg-[#FFFDF8] px-2.5 py-0.5 shadow-[0_1px_3px_rgba(20,17,15,0.08)]"
            style={{ gap: c(0.1) }}
          >
            <p
              className="min-w-0 truncate font-mono text-[#14110F]"
              style={{ fontSize: c(0.108) }}
            >
              <strong className="uppercase">{activeFeedback.title}:</strong>{" "}
              {activeFeedback.detail}
            </p>
            {activeFeedback.action && activeFeedback.actionLabel ? (
              <button
                type="button"
                data-no-flip="true"
                onClick={activeFeedback.action}
                className="shrink-0 cursor-pointer rounded-full bg-[#14110F] font-mono uppercase text-[#FFFDF8] hover:bg-[#FF6A13]"
                style={{ padding: `${c(0.02)} ${c(0.08)}`, fontSize: c(0.095) }}
              >
                {activeFeedback.actionLabel}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* 3. Bottom CORE VALUES / SHIPPED PROJECTS 3-card showcase */}
      <div className="relative">
        <div style={{ marginBottom: c(0.08) }}>
          <p
            className="font-mono font-bold uppercase text-[#14110F]"
            style={{
              fontSize: c(0.138),
              letterSpacing: "0.08em",
              lineHeight: 1.05,
            }}
          >
            CORE VALUES
          </p>
          <p
            className="font-mono font-medium uppercase text-[#14110F]/65"
            style={{
              fontSize: c(0.115),
              letterSpacing: "0.08em",
              lineHeight: 1.1,
            }}
          >
            SHIPPED PROJECTS
          </p>
        </div>

        <div className="grid grid-cols-3" style={{ gap: c(0.11) }}>
          {featuredProjects.slice(0, 3).map((project, i) => {
            const cardTheme = PROJECT_CARD_THEMES[i % PROJECT_CARD_THEMES.length];
            const isSelected = activeCard === project.id;
            return (
              <div
                key={project.id}
                role="button"
                tabIndex={0}
                data-no-flip="true"
                aria-pressed={isSelected}
                aria-label={`Inspect ${project.name}`}
                onClick={() => {
                  setActiveCard((prev) =>
                    prev === project.id ? null : project.id,
                  );
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveCard((prev) =>
                      prev === project.id ? null : project.id,
                    );
                  }
                }}
                style={{
                  backgroundColor: cardTheme.bg,
                  color: "#14110F",
                  padding: `${c(0.11)} ${c(0.11)} ${c(0.12)}`,
                  borderRadius: c(0.13),
                  minHeight: c(2.48),
                  gap: c(0.07),
                  transform: isSelected ? "scale(1.02)" : "scale(1)",
                  boxShadow: isSelected
                    ? "0 0 0 2px #14110F, 0 4px 10px rgba(20,17,15,0.16)"
                    : "0 3px 7px rgba(20,17,15,0.12)",
                  transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="relative flex cursor-pointer flex-col justify-between text-left hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
              >
                <div>
                  {/* Top row: white numeral + hand-drawn doodle */}
                  <div className="flex items-start justify-between">
                    <span
                      className="font-mono font-bold leading-none text-white/95"
                      style={{ fontSize: c(0.26) }}
                    >
                      {cardTheme.num}
                    </span>

                    <svg
                      viewBox="0 0 24 18"
                      aria-hidden="true"
                      style={{ width: c(0.25), height: c(0.2) }}
                    >
                      {cardTheme.doodle === "zigzag" ? (
                        <polyline
                          points="2,14 7,4 12,13 17,4 22,12"
                          fill="none"
                          stroke="rgba(255,255,255,0.78)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : cardTheme.doodle === "slash" ? (
                        <line
                          x1="6"
                          y1="15"
                          x2="18"
                          y2="3"
                          stroke="rgba(255,255,255,0.82)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      ) : (
                        <path
                          d="M3 10 Q7 4 11 10 T19 9"
                          fill="none"
                          stroke="rgba(255,255,255,0.8)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      )}
                    </svg>
                  </div>

                  {/* Condensed uppercase project title */}
                  <p
                    className="font-display uppercase leading-[0.95] text-[#14110F]"
                    style={{ fontSize: c(0.27), marginTop: c(0.06) }}
                  >
                    {project.name}
                  </p>

                  {project.stackLabel ? (
                    <p
                      className="font-sans font-bold text-[#14110F]/86"
                      style={{
                        fontSize: c(0.112),
                        lineHeight: 1.22,
                        marginTop: c(0.04),
                      }}
                    >
                      {project.stackLabel}
                    </p>
                  ) : null}

                  <p
                    className="line-clamp-4 font-sans text-[#14110F]/88"
                    style={{
                      fontSize: c(0.122),
                      lineHeight: 1.28,
                      marginTop: c(0.055),
                    }}
                  >
                    {project.oneLiner}
                  </p>
                </div>

                {/* Card footer action + optional real live/repo links */}
                <div style={{ paddingTop: c(0.05) }}>
                  <button
                    type="button"
                    data-no-flip="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateSpreadOrSection("projects");
                    }}
                    className="block w-full cursor-pointer text-left font-mono font-bold uppercase text-[#14110F] transition-opacity hover:opacity-75"
                    style={{ fontSize: c(0.092), lineHeight: 1.24 }}
                  >
                    {cardTheme.ctaLabel}
                  </button>

                  {project.liveUrl || project.githubUrl ? (
                    <div
                      className="flex flex-wrap items-center font-mono font-semibold text-[#14110F]"
                      style={{
                        gap: c(0.08),
                        marginTop: c(0.03),
                        fontSize: c(0.09),
                      }}
                    >
                      {project.liveUrl ? (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-no-flip="true"
                          onClick={(e) => e.stopPropagation()}
                          className="hover:underline"
                        >
                          [Live App ↗]
                        </a>
                      ) : null}
                      {project.githubUrl ? (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-no-flip="true"
                          onClick={(e) => e.stopPropagation()}
                          className="hover:underline"
                        >
                          [Repo ↗]
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
