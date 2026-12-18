"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import ContactModal from "@/components/ContactModal";
import { siteData, socials, type SocialLink } from "@/data/site";
import {
  FOOTER_TOAST_DURATION_MS,
  getFooterToastVariants,
} from "@/lib/footerMotion";
import { play } from "@/lib/sound";
import { isDevMode, isTodo } from "@/lib/todo";

function stripMailto(value: string): string {
  return value.replace(/^mailto:/i, "").trim();
}

function copyTextFallback(text: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export function FooterTop() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [copied, setCopied] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const rawEmail = socials.email;
  const displayEmail = stripMailto(rawEmail);
  const emailIsTodo = isTodo(displayEmail) || isTodo(rawEmail);
  const devMode = isDevMode();

  const emailHref = rawEmail.startsWith("mailto:")
    ? rawEmail
    : `mailto:${displayEmail}`;

  const firstAvailableSocial: SocialLink | undefined = siteData.socials.find(
    (item) => item.platform !== "email" && !isTodo(item.href),
  );

  const handleCopy = async () => {
    play("velvetindex", { volume: 0.5 });
    if (!displayEmail || emailIsTodo) return;

    let didCopy = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(displayEmail);
        didCopy = true;
      } else {
        didCopy = copyTextFallback(displayEmail);
      }
    } catch {
      didCopy = copyTextFallback(displayEmail);
    }

    if (!didCopy) return;

    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, FOOTER_TOAST_DURATION_MS);
  };

  const toastVariants = getFooterToastVariants(prefersReducedMotion);

  return (
    <div className="flex w-full flex-col items-start">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-[#8C867E]">
        SAY HELLO
      </p>

      {emailIsTodo ? (
        devMode ? (
          <div className="mb-7 flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#FFFDF8]/30 px-4 py-3 font-sans text-base text-[#FFFDF8]/70">
              <span>Email: socials.email</span>
              <span className="rounded bg-[#FF6A13]/20 px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-[#FF6A13]">
                TODO
              </span>
            </span>
          </div>
        ) : firstAvailableSocial ? (
          <div className="mb-7">
            <a
              href={firstAvailableSocial.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play("velvetindex", { volume: 0.5 })}
              className="group inline-flex items-center gap-3 rounded-full bg-[#FF6A13] px-6 py-3.5 font-sans text-base font-medium text-[#14110F] transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
            >
              <span>Get in touch</span>
              <ArrowUpRight
                aria-hidden="true"
                className={`h-5 w-5 transition-transform duration-300 ${
                  prefersReducedMotion ? "" : "group-hover:rotate-45"
                }`}
              />
            </a>
          </div>
        ) : null
      ) : (
        <div className="group/email mb-7 flex w-full flex-wrap items-center gap-4">
          <a
            href={emailHref}
            onClick={() => play("velvetindex", { volume: 0.5 })}
            className="min-w-0 max-w-full rounded-sm font-sans text-[clamp(19px,4.5vw,40px)] font-medium leading-[1.12] tracking-[-0.02em] text-[#FFFDF8] transition-colors duration-200 hover:text-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13] lg:text-[clamp(28px,2.75vw,40px)]"
          >
            {displayEmail}
          </a>

          <div className="flex items-center gap-3">
            <button
              ref={triggerBtnRef}
              type="button"
              onClick={() => {
                play("velvetindex", { volume: 0.5 });
                setModalOpen(true);
              }}
              aria-label="Open contact email form"
              aria-haspopup="dialog"
              aria-expanded={modalOpen}
              className="group/btn inline-flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#FF6A13] text-[#14110F] transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
            >
              <ArrowUpRight
                aria-hidden="true"
                className={`h-6 w-6 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  prefersReducedMotion ? "" : "group-hover/btn:rotate-45"
                }`}
              />
            </button>

            <div className="relative inline-flex items-center">
              <button
                type="button"
                onClick={handleCopy}
                aria-label={`Copy ${displayEmail}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(255,253,248,0.18)] bg-[#FFFDF8]/[0.04] px-3 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#FFFDF8] opacity-0 transition-opacity duration-200 hover:border-[#FF6A13] hover:text-[#FF6A13] group-hover/email:opacity-100 group-focus-within/email:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] [@media(hover:none)]:opacity-100"
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Copy</span>
              </button>

              <div
                aria-live="polite"
                aria-atomic="true"
                className="ml-2 inline-flex min-h-[24px] items-center"
              >
                <AnimatePresence>
                  {copied ? (
                    <motion.span
                      key="copied-toast"
                      variants={toastVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="inline-flex items-center gap-1 rounded-full border border-[#3DDC84]/40 bg-[#1F1A17] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#3DDC84]"
                    >
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Copied</span>
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#3DDC84]"
          />
          <span className="font-sans text-sm font-medium text-[#FFFDF8]">
            Open to internships
          </span>
        </span>

        <span
          aria-hidden="true"
          className="font-mono text-xs text-[#8C867E]/60"
        >
          ·
        </span>

        <span className="font-sans text-sm text-[#8C867E]">
          Based in {siteData.location}
        </span>
      </div>

      {!emailIsTodo ? (
        <ContactModal
          open={modalOpen}
          toEmail={displayEmail}
          onClose={() => setModalOpen(false)}
          returnFocusRef={triggerBtnRef}
        />
      ) : null}
    </div>
  );
}

export default FooterTop;
