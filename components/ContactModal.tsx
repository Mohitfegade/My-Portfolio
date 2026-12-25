"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Loader2, Mail, Send, X } from "lucide-react";
import { play } from "@/lib/sound";

export interface ContactModalProps {
  open: boolean;
  toEmail: string;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

const emptySubscribe = () => () => {};

/**
 * Portal modal opened by clicking the orange circular arrow CTA in FooterTop.
 * Submits visitor messages to `POST /api/contact`, with a pre-filled `mailto:` fallback.
 */
export function ContactModal({
  open,
  toEmail,
  onClose,
  returnFocusRef,
}: ContactModalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const titleId = useId();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFallbackMailto, setShowFallbackMailto] = useState(false);

  // Manage body scroll lock, Escape dismissal, and focus entry/return cleanly
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const focusTimer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      };
      window.addEventListener("keydown", onKeyDown);

      return () => {
        window.clearTimeout(focusTimer);
        document.body.style.overflow = prevOverflow;
        window.removeEventListener("keydown", onKeyDown);
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }
  }, [open, onClose, returnFocusRef]);

  const mailtoFallbackHref = (() => {
    const cleanSubject = encodeURIComponent(
      subject.trim() || `Hello Mohit — from ${name.trim() || "Portfolio"}`
    );
    const cleanBody = encodeURIComponent(
      `${message.trim()}\n\n— ${name.trim()}${email.trim() ? ` (${email.trim()})` : ""}`
    );
    return `mailto:${toEmail}?subject=${cleanSubject}&body=${cleanBody}`;
  })();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;

    play("velvetindex", { volume: 0.45 });
    setStatus("sending");
    setErrorMsg(null);
    setShowFallbackMailto(false);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          website,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        code?: string;
      } | null;

      if (!res.ok || !payload?.ok) {
        setStatus("error");
        setErrorMsg(
          payload?.error || "Could not send message right now. Please try again."
        );
        if (
          payload?.code === "EMAIL_NOT_CONFIGURED" ||
          payload?.code === "SEND_FAILED"
        ) {
          setShowFallbackMailto(true);
        }
        return;
      }

      setStatus("sent");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMsg("Network error while sending. Please check your connection.");
      setShowFallbackMailto(true);
    }
  };

  const resetForm = () => {
    setStatus("idle");
    setErrorMsg(null);
    setShowFallbackMailto(false);
    window.setTimeout(() => nameInputRef.current?.focus(), 30);
  };

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="contact-modal-backdrop"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#14110F]/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            key="contact-modal-card"
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[520px] overflow-hidden rounded-[26px] border border-[#FFFDF8]/15 bg-[#14110F] p-6 text-[#FFFDF8] shadow-[0_24px_64px_rgba(0,0,0,0.55)] sm:p-7"
          >
            {/* Header */}
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF6A13]">
                  SAY HELLO · DIRECT MAIL
                </p>
                <h2
                  id={titleId}
                  className="mt-1 font-display text-3xl uppercase tracking-tight text-[#FFFDF8] sm:text-4xl"
                >
                  Send me a note<span className="text-[#FF6A13]">.</span>
                </h2>
                <p className="mt-1 font-mono text-xs text-[#8C867E]">
                  Delivers straight to{" "}
                  <span className="text-[#FFFDF8]/85">{toEmail}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close contact form"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#FFFDF8]/15 bg-[#FFFDF8]/[0.05] text-[#FFFDF8] transition-colors hover:border-[#FF6A13] hover:text-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {status === "sent" ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-[#3DDC84]/35 bg-[#3DDC84]/10 p-5 text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#3DDC84] text-[#14110F]">
                    <Check className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-sans text-lg font-semibold text-[#FFFDF8]">
                      Message delivered!
                    </p>
                    <p className="font-mono text-xs text-[#FFFDF8]/75">
                      Sent directly to {toEmail}.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="cursor-pointer rounded-full border border-[#FFFDF8]/20 px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#FFFDF8] transition-colors hover:border-[#FF6A13] hover:text-[#FF6A13]"
                  >
                    Send another
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-full bg-[#FF6A13] px-5 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#14110F] transition-opacity hover:opacity-90"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Honeypot */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                >
                  <label>
                    Company Website
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-[#8C867E]"
                    >
                      Your Name *
                    </label>
                    <input
                      ref={nameInputRef}
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Alex Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[#FFFDF8]/15 bg-[#FFFDF8]/[0.05] px-3.5 py-2.5 font-sans text-sm text-[#FFFDF8] placeholder:text-[#8C867E]/60 focus:border-[#FF6A13] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-[#8C867E]"
                    >
                      Your Email *
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      placeholder="alex@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#FFFDF8]/15 bg-[#FFFDF8]/[0.05] px-3.5 py-2.5 font-sans text-sm text-[#FFFDF8] placeholder:text-[#8C867E]/60 focus:border-[#FF6A13] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-[#8C867E]"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    maxLength={160}
                    placeholder="Internship / Collaboration / Just saying hi"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-[#FFFDF8]/15 bg-[#FFFDF8]/[0.05] px-3.5 py-2.5 font-sans text-sm text-[#FFFDF8] placeholder:text-[#8C867E]/60 focus:border-[#FF6A13] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="contact-message"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[#8C867E]"
                    >
                      Message *
                    </label>
                    <span className="font-mono text-[10px] text-[#8C867E]">
                      {message.length}/4000
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    minLength={3}
                    maxLength={4000}
                    rows={4}
                    placeholder="Hey Mohit, I came across your portfolio..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full resize-none rounded-xl border border-[#FFFDF8]/15 bg-[#FFFDF8]/[0.05] px-3.5 py-2.5 font-sans text-sm text-[#FFFDF8] placeholder:text-[#8C867E]/60 focus:border-[#FF6A13] focus:outline-none"
                  />
                </div>

                {status === "error" && errorMsg ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#EA5242]/45 bg-[#EA5242]/12 px-3.5 py-2.5 text-xs text-[#FFFDF8]"
                  >
                    <p>{errorMsg}</p>
                    {showFallbackMailto ? (
                      <a
                        href={mailtoFallbackHref}
                        className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#FF6A13] underline underline-offset-2 hover:opacity-90"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open in Email App instead</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <a
                    href={`mailto:${toEmail}`}
                    className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#8C867E] transition-colors hover:text-[#FFFDF8]"
                  >
                    <span>Or open email app</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF6A13] px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#14110F] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
                  >
                    {status === "sending" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <span>Send Email</span>
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

export default ContactModal;
