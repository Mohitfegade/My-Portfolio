"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { enabledNavLinks } from "@/data/navLinks";
import { siteData, type NavLink } from "@/data/site";
import { MOTION_EASE } from "@/lib/motion";
import { play } from "@/lib/sound";

const DEFAULT_MOBILE_LINKS: NavLink[] = enabledNavLinks.map((item) => ({
  label: item.label,
  href: item.href,
}));

export interface MobileMenuProps {
  isOpen?: boolean;
  onClose?: () => void;
  links?: NavLink[];
  activeHref?: string;
  resumePath?: string;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export function MobileMenu({
  isOpen: isOpenProp,
  onClose,
  links = DEFAULT_MOBILE_LINKS,
  activeHref,
  resumePath = siteData.resume.path,
}: MobileMenuProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = isOpenProp !== undefined;
  const open = isControlled ? isOpenProp : internalOpen;

  const isClient = useIsClient();
  const prefersReducedMotion = useReducedMotion();
  const menuId = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const previousOverflowRef = useRef<string | null>(null);

  const handleClose = useCallback(() => {
    if (!isControlled) {
      setInternalOpen(false);
    }
    onClose?.();
  }, [isControlled, onClose]);

  const handleToggle = useCallback(() => {
    play("velvetindex", { volume: 0.5 });
    if (isControlled) {
      if (open) {
        onClose?.();
      }
      return;
    }
    setInternalOpen((prev) => !prev);
  }, [isControlled, open, onClose]);

  const restoreBodyOverflow = useCallback(() => {
    if (previousOverflowRef.current !== null) {
      document.body.style.overflow = previousOverflowRef.current;
      previousOverflowRef.current = null;
    }
  }, []);

  // Lock body scroll while the menu is open and restore on close/unmount.
  useEffect(() => {
    if (!open) return;

    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      restoreBodyOverflow();
    };
  }, [open, restoreBodyOverflow]);

  // Move focus into the dialog on open, and return focus to the trigger on close.
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const rafId = requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
      wasOpenRef.current = true;
      return () => cancelAnimationFrame(rafId);
    }

    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  // Handle Escape key and Tab focus trap while the dialog is open.
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (el) =>
          el.getClientRects().length > 0 &&
          window.getComputedStyle(el).visibility !== "hidden",
      );

      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, handleClose]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    play("velvetindex", { volume: 0.5 });
    restoreBodyOverflow();
    handleClose();

    if (!href.startsWith("#")) return;

    event.preventDefault();
    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

    requestAnimationFrame(() => {
      if (href === "#" || href === "#top") {
        window.scrollTo({ top: 0, behavior });
        window.history.replaceState(null, "", href);
        return;
      }

      const target = document.getElementById(href.slice(1));
      if (target) {
        target.scrollIntoView({ behavior, block: "start" });
        window.history.pushState(null, "", href);
      }
    });
  };

  const overlayVariants: Variants = {
    hidden: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : -12,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.28,
        ease: MOTION_EASE,
      },
    },
    exit: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : -8,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.2,
        ease: MOTION_EASE,
      },
    },
  };

  const listVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.06,
        delayChildren: prefersReducedMotion ? 0 : 0.08,
      },
    },
    exit: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.03,
        staggerDirection: -1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : 18,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.38,
        ease: MOTION_EASE,
      },
    },
    exit: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : 8,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.16,
        ease: MOTION_EASE,
      },
    },
  };

  const overlay = (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="mobile-menu-overlay"
          ref={dialogRef}
          id={menuId}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          tabIndex={-1}
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[60] flex flex-col justify-between bg-[var(--bg)] px-6 py-5 text-ink md:hidden"
        >
          {/* Top bar */}
          <div className="flex items-center justify-between border-b border-[var(--ink)]/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span
                className="h-2 w-2 rounded-full bg-accent"
                aria-hidden="true"
              />
              <span className="font-mono text-xs uppercase tracking-widest text-[var(--ink)]/70">
                {siteData.name} · Menu
              </span>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => {
                play("velvetindex", { volume: 0.5 });
                handleClose();
              }}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--ink)]/15 bg-[var(--surface)] text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Primary navigation links */}
          <motion.nav
            aria-label="Mobile navigation"
            variants={listVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="my-auto flex flex-col gap-3 py-6"
          >
            {links.map((link, index) => {
              const isActive = activeHref === link.href;
              return (
                <motion.div key={link.href} variants={itemVariants}>
                  <a
                    href={link.href}
                    onClick={(event) => handleLinkClick(event, link.href)}
                    aria-current={isActive ? "page" : undefined}
                    className={`group flex items-baseline justify-between border-b border-[var(--ink)]/10 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isActive
                        ? "text-accent"
                        : "text-ink hover:text-accent"
                    }`}
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs tracking-widest text-accent">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-4xl uppercase tracking-tight transition-transform duration-200 group-hover:translate-x-1.5 sm:text-5xl">
                        {link.label}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="h-5 w-5 opacity-40 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </a>
                </motion.div>
              );
            })}
          </motion.nav>

          {/* Bottom Resume CTA */}
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col gap-4 border-t border-[var(--ink)]/10 pt-5"
          >
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-[var(--ink)]/60">
              <span>{siteData.availability}</span>
              <span>{siteData.resume.caption}</span>
            </div>

            <a
              href={resumePath}
              onClick={() => {
                play("velvetindex", { volume: 0.5 });
                handleClose();
              }}
              className="inline-flex w-full items-center justify-between rounded-md bg-[var(--ink)] px-5 py-3.5 font-mono text-xs uppercase tracking-widest text-[var(--bg)] transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>{siteData.resume.buttonLabel}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Open navigation menu"
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--ink)]/15 bg-[var(--surface)]/80 text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      {isClient ? createPortal(overlay, document.body) : null}
    </>
  );
}

export default MobileMenu;
