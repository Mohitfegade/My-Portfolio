"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowUpRight, Mail } from "lucide-react";
import { useOptionalBook } from "@/components/book/useFlipController";
import { c } from "@/lib/story/stageUnits";
import type { SpreadId } from "@/lib/story/types";

/**
 * Compatibility helper retained for any spread-side conditional ornaments.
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
 * Blue duotone halftone passport portrait (~2.75c x 3.45c) with solid coral
 * offset block (+0.12c right/down), matching Reference 2.
 */
export function PassportPortraitFrame({
  src,
  fallbackSrc,
  alt,
}: {
  src: string;
  fallbackSrc: string;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = failed || !src ? fallbackSrc : src;

  return (
    <div
      className="relative shrink-0"
      style={{
        width: c(2.68),
        height: c(3.38),
      }}
    >
      <div
        aria-hidden="true"
        className="absolute bg-[#EA5242]"
        style={{
          top: c(0.12),
          left: c(0.12),
          width: "100%",
          height: "100%",
          borderRadius: c(0.18),
        }}
      />

      <div
        className="relative h-full w-full overflow-hidden border-[1.5px] border-[#14110F] bg-[#275CB5]"
        style={{ borderRadius: c(0.18) }}
      >
        <Image
          src={resolvedSrc}
          alt={alt}
          fill
          sizes="190px"
          loading="lazy"
          className="object-cover object-top grayscale contrast-125 brightness-105 mix-blend-luminosity"
          onError={() => {
            if (!failed) setFailed(true);
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#275CB5]/45 mix-blend-multiply"
        />
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(20,17,15,0.28) 0.85px, transparent 0.85px)",
            backgroundSize: "4px 4px",
          }}
          className="pointer-events-none absolute inset-0 opacity-35 mix-blend-multiply"
        />
      </div>
    </div>
  );
}

/**
 * Compact route strip (Bamnod -> Bhusawal -> Pune) with dotted path that
 * draws when the About spread opens.
 */
export function AboutRoutePath({ route }: { route: readonly string[] }) {
  const book = useOptionalBook();
  const isOpen =
    book === null || book.activeSpreadId === "about" || book.isMobile;
  const reducedMotion = book?.reducedMotion ?? false;

  const stops = route.slice(0, 3);
  if (stops.length === 0) return null;

  return (
    <div
      className="relative flex items-center justify-between border-y border-[#14110F]/15"
      style={{ gap: c(0.08), padding: `${c(0.08)} 0` }}
    >
      <svg
        viewBox="0 0 320 28"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-1/2 h-5 w-[calc(100%-1.5rem)] -translate-y-1/2 overflow-visible"
      >
        <path
          d="M 10 20 Q 90 2 160 15 T 310 10"
          fill="none"
          stroke="#EA5242"
          strokeWidth="1.8"
          strokeDasharray="4 4"
          pathLength={100}
          style={{
            strokeDashoffset: reducedMotion || isOpen ? 0 : 100,
            transition: reducedMotion
              ? "none"
              : "stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1) 250ms",
          }}
        />
      </svg>

      {stops.map((city) => (
        <span
          key={city}
          className="relative z-[1] inline-flex items-center gap-1 rounded-full border border-[#14110F]/20 bg-[#FAF7F2] font-mono uppercase text-[#14110F]"
          style={{
            padding: `${c(0.03)} ${c(0.11)}`,
            fontSize: c(0.125),
            letterSpacing: "0.08em",
          }}
        >
          <span
            className="rounded-full bg-[#EA5242]"
            style={{ width: c(0.07), height: c(0.07) }}
            aria-hidden="true"
          />
          {city}
        </span>
      ))}
    </div>
  );
}

export function AboutSayHiButton({
  email,
  emailIsTodo,
}: {
  email: string;
  emailIsTodo: boolean;
}) {
  const book = useOptionalBook();

  const linkClass =
    "inline-flex items-center gap-1 rounded-full bg-[#14110F] font-mono uppercase text-[#FFFDF8] transition-colors hover:bg-[#EA5242] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]";

  const linkStyle: React.CSSProperties = {
    padding: `${c(0.08)} ${c(0.15)}`,
    fontSize: c(0.135),
    letterSpacing: "0.12em",
  };

  if (!emailIsTodo) {
    return (
      <a href={`mailto:${email}`} style={linkStyle} className={linkClass}>
        <Mail style={{ width: c(0.15), height: c(0.15) }} aria-hidden="true" />
        <span>Say hi</span>
      </a>
    );
  }

  return (
    <a
      href="#hello"
      onClick={(event) => {
        if (!book) return;
        const helloIdx = book.spreads.findIndex((s) => s.id === "hello");
        if (helloIdx === -1) return;
        event.preventDefault();
        book.goTo(helloIdx + 1);
      }}
      style={linkStyle}
      className={linkClass}
    >
      <span>Say hi</span>
      <ArrowUpRight style={{ width: c(0.15), height: c(0.15) }} aria-hidden="true" />
    </a>
  );
}
