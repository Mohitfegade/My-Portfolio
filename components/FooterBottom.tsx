"use client";

import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { play } from "@/lib/sound";

export function FooterRule({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-px w-full bg-[rgba(255,253,248,0.12)] ${className}`.trim()}
    />
  );
}

export interface FooterBottomProps {
  copyrightText?: string;
}

export function FooterBottom({
  copyrightText = "© 2026 Mohit Fegade",
}: FooterBottomProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const handleBackToTop = () => {
    play("velvetindex", { volume: 0.5 });
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="flex w-full flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tracking-wide text-[#8C867E]">
        <p>{copyrightText}</p>
        <span aria-hidden="true">·</span>
        <Link
          href="/privacy"
          className="rounded-sm transition-colors duration-200 hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
        >
          Privacy
        </Link>
      </div>

      <button
        type="button"
        onClick={handleBackToTop}
        aria-label="Back to top"
        className="group inline-flex items-center gap-2 rounded-sm font-mono text-xs uppercase tracking-[0.14em] text-[#8C867E] transition-colors duration-200 hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
      >
        <span>Back to top</span>
        <ArrowUp
          aria-hidden="true"
          className={`h-3.5 w-3.5 text-[#8C867E] transition-all duration-200 group-hover:text-[#FF6A13] ${
            prefersReducedMotion ? "" : "group-hover:-translate-y-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default FooterBottom;
