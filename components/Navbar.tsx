"use client";

import {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import {
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { enabledNavLinks } from "@/data/navLinks";
import { siteData, type NavLink } from "@/data/site";
import { useActiveSection } from "@/hooks/useActiveSection";
import { HERO_SEQUENCE_DELAYS, MOTION_EASE } from "@/lib/motion";
import { play } from "@/lib/sound";
import { Magnetic } from "@/components/ui/Magnetic";
import MobileMenu from "./MobileMenu";

const subscribeNoop = () => () => {};
const getTrue = () => true;
const getFalse = () => false;

export interface NavbarProps {
  links?: NavLink[];
  activeHref?: string;
}

const SCROLL_HIDE_THRESHOLD = 64;
const SCROLL_DELTA_MIN = 4;

const DEFAULT_NAV_LINKS: NavLink[] = enabledNavLinks.map((item) => ({
  label: item.label,
  href: item.href,
}));

export function Navbar({
  links = DEFAULT_NAV_LINKS,
  activeHref,
}: NavbarProps) {
  const rawReducedMotion = useReducedMotion();
  const isClient = useSyncExternalStore(subscribeNoop, getTrue, getFalse);
  const prefersReducedMotion = isClient ? Boolean(rawReducedMotion) : false;
  const { scrollY } = useScroll();

  const resolvedLinks = useMemo(() => links, [links]);
  const isCompactResume = resolvedLinks.length > 6;

  const {
    activeHref: currentActive,
    lockToHref,
    updateFromScroll,
  } = useActiveSection({
    links: resolvedLinks,
    activeHref,
  });

  const [isHidden, setIsHidden] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const lastScrollYRef = useRef(0);

  useMotionValueEvent(scrollY, "change", (latest) => {
    updateFromScroll(latest);

    const prev = lastScrollYRef.current;
    lastScrollYRef.current = latest;

    if (latest <= SCROLL_HIDE_THRESHOLD) {
      setIsHidden(false);
      return;
    }

    const delta = latest - prev;
    if (Math.abs(delta) < SCROLL_DELTA_MIN) return;

    if (delta > 0) {
      setHasEntered(true);
      setIsHidden(true);
    } else {
      setIsHidden(false);
    }
  });

  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    play("velvetindex", { volume: 0.5 });
    if (!href.startsWith("#")) return;
    event.preventDefault();

    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";
    lockToHref(href, 750);

    if (href === "#home" || href === "#top" || href === "#") {
      const homeTarget =
        document.getElementById("home") ?? document.getElementById("top");
      if (homeTarget) {
        homeTarget.scrollIntoView({ behavior, block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior });
      }

      window.history.replaceState(null, "", href);
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (target) {
      target.scrollIntoView({ behavior, block: "start" });
      window.history.pushState(null, "", href);
    } else {
      window.history.replaceState(null, "", href);
    }
  };

  const transition = prefersReducedMotion
    ? { duration: 0, delay: 0 }
    : hasEntered
      ? { duration: 0.26, delay: 0, ease: MOTION_EASE }
      : { duration: 0.5, delay: HERO_SEQUENCE_DELAYS.navbar, ease: MOTION_EASE };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-navbar flex justify-center">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:pointer-events-auto focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:rounded-full focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-widest focus:text-[var(--bg)] focus:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Skip to main content
      </a>
      <motion.header
        initial={prefersReducedMotion ? false : { opacity: 0, y: -24 }}
        animate={{
          opacity: isHidden ? 0 : 1,
          y: isHidden ? -96 : 0,
        }}
        transition={transition}
        onAnimationComplete={() => {
          if (!hasEntered) setHasEntered(true);
        }}
        onFocusCapture={() => setIsHidden(false)}
        className={`flex h-[var(--nav-height)] w-[calc(100%-2rem)] max-w-[880px] items-center justify-between rounded-full border border-[var(--ink)]/10 bg-[var(--surface)]/80 px-4 shadow-[0_4px_24px_rgba(20,17,15,0.06)] backdrop-blur-md md:px-6 ${
          isHidden ? "pointer-events-none" : "pointer-events-auto"
        }`}
      >
        <a
          href="#home"
          onClick={(event) => handleAnchorClick(event, "#home")}
          className="font-display text-2xl leading-none tracking-tight text-ink transition-opacity hover:opacity-80"
        >
          <span aria-hidden="true">
            M<span className="text-accent">.</span>
          </span>
          <span className="sr-only">
            {siteData.fullName} — back to top
          </span>
        </a>

        <LayoutGroup id="navbar-active-indicator">
          <nav
            aria-label="Primary navigation"
            className={`hidden items-center md:flex ${
              isCompactResume ? "gap-5 lg:gap-7" : "gap-7"
            }`}
          >
            {resolvedLinks.map((link) => {
              const isActive = currentActive === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(event) => handleAnchorClick(event, link.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative whitespace-nowrap py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
                    isActive
                      ? "text-ink"
                      : "text-[var(--ink)]/70 hover:text-ink"
                  }`}
                >
                  {link.label}
                  {isActive ? (
                    <motion.span
                      layoutId="navbar-active-underline"
                      aria-hidden="true"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 32 }
                      }
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-accent"
                    />
                  ) : null}
                </a>
              );
            })}
          </nav>
        </LayoutGroup>

        <div className="flex items-center">
          <Magnetic
            zonePadding={{ top: 20, right: 20, bottom: 20, left: 10 }}
            className="hidden md:inline-flex"
          >
            {({ buttonRef, innerRef }) => (
              <a
                ref={buttonRef}
                href={siteData.resume.path}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => play("velvetindex", { volume: 0.5 })}
                aria-label={`Open ${siteData.fullName}'s resume PDF`}
                className="inline-flex items-center rounded-full bg-accent px-4 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-ink transition-opacity hover:opacity-90"
              >
                <span ref={innerRef} className="inline-flex items-center gap-1.5">
                  <span
                    className={
                      isCompactResume ? "hidden min-[1100px]:inline" : undefined
                    }
                  >
                    Resume
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
            )}
          </Magnetic>

          <div className="md:hidden">
            <MobileMenu
              links={resolvedLinks}
              activeHref={currentActive}
              resumePath={siteData.resume.path}
            />
          </div>
        </div>
      </motion.header>
    </div>
  );
}

export default Navbar;
