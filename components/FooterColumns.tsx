"use client";

import type { MouseEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { enabledNavLinks } from "@/data/navLinks";
import {
  siteData,
  type NavLink,
  type SocialLink,
  type SocialPlatform,
} from "@/data/site";
import { play } from "@/lib/sound";
import { isTodo, shouldRenderTodoValue } from "@/lib/todo";

const DEFAULT_SITE_LINKS: NavLink[] = enabledNavLinks.map((item) => ({
  label: item.label,
  href: item.href,
}));

export interface FooterColumnsProps {
  siteLinks?: readonly NavLink[];
  socialLinks?: readonly SocialLink[];
}

const FOLLOW_ORDER: readonly SocialPlatform[] = [
  "linkedin",
  "github",
  "youtube",
  "instagram",
];

function SlidingLinkLabel({
  label,
  reducedMotion,
}: {
  label: string;
  reducedMotion: boolean;
}) {
  return (
    <span className="relative inline-flex overflow-hidden leading-[1.35]">
      <span
        className={`inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          reducedMotion
            ? "transition-colors group-hover:text-[#FF6A13]"
            : "group-hover:-translate-y-full"
        }`}
      >
        {label}
      </span>
      {!reducedMotion ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 inline-block translate-y-full text-[#FF6A13] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0"
        >
          {label}
        </span>
      ) : null}
    </span>
  );
}

export function FooterColumns({
  siteLinks = DEFAULT_SITE_LINKS,
  socialLinks = siteData.socials,
}: FooterColumnsProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const followItems = FOLLOW_ORDER.map((platform) =>
    socialLinks.find((item) => item.platform === platform),
  ).filter((item): item is SocialLink => Boolean(item));

  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    play("velvetindex", { volume: 0.5 });
    if (!href.startsWith("#")) return;
    event.preventDefault();

    const target = document.getElementById(href.slice(1));
    if (!target) return;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
    window.history.pushState(null, "", href);
  };

  return (
    <nav
      aria-label="Footer"
      className="grid w-full grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10"
    >
      <div>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-[#8C867E]">
          SITE
        </h2>
        <ul className="space-y-3">
          {siteLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={(event) => handleAnchorClick(event, link.href)}
                className="group inline-flex items-center rounded-sm font-sans text-[15px] text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
              >
                <SlidingLinkLabel
                  label={link.label}
                  reducedMotion={prefersReducedMotion}
                />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-[#8C867E]">
          FOLLOW
        </h2>
        <ul className="space-y-3">
          {followItems.map((social) => {
            if (!shouldRenderTodoValue(social.href)) {
              return null;
            }

            if (isTodo(social.href)) {
              return (
                <li key={social.platform}>
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-dashed border-[#FFFDF8]/30 px-2 py-0.5 font-sans text-[13px] text-[#FFFDF8]/65">
                    <span>{social.label}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#FF6A13]">
                      TODO
                    </span>
                  </span>
                </li>
              );
            }

            return (
              <li key={social.platform}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => play("velvetindex", { volume: 0.5 })}
                  className="group inline-flex items-center gap-1.5 rounded-sm font-sans text-[15px] text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
                >
                  <SlidingLinkLabel
                    label={social.label}
                    reducedMotion={prefersReducedMotion}
                  />
                  <ArrowUpRight
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 text-[#8C867E] transition-all duration-300 group-hover:text-[#FF6A13] ${
                      prefersReducedMotion
                        ? ""
                        : "group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    }`}
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

export default FooterColumns;
