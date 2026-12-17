import { ArrowUpRight, FileText } from "lucide-react";
import { MrzStrip } from "@/components/book/art";
import {
  AboutRoutePath,
  AboutSayHiButton,
  PassportPortraitFrame,
} from "@/components/story/AboutClient";
import type { StoryData } from "@/data/story";
import { c } from "@/lib/story/stageUnits";
import type { Spread } from "@/lib/story/types";
import { isDevMode, isTodo } from "@/lib/todo";

interface StampSlotData {
  id: string;
  label: string;
  sublabel: string;
  color: string;
  filled: boolean;
}

const STAMP_PALETTE = ["#275CB5", "#EA5242", "#2F855A", "#D97706", "#7C3AED"];

function buildStampSlots(data: StoryData): StampSlotData[] {
  const realEntries: Array<{ label: string; sublabel: string }> = [];

  for (const role of data.about.roles) {
    if (role && !isTodo(role)) {
      realEntries.push({
        label: role.toUpperCase(),
        sublabel: "ROLE",
      });
    }
  }

  for (const stop of data.about.route) {
    if (stop && !isTodo(stop)) {
      realEntries.push({
        label: stop.toUpperCase(),
        sublabel: "STOP",
      });
    }
  }

  for (const field of data.about.fields) {
    if (field.value && !isTodo(field.value) && realEntries.length < 8) {
      if (field.label === "PROGRAM" || field.label === "FOCUS") {
        realEntries.push({
          label: field.value.toUpperCase(),
          sublabel: field.label,
        });
      }
    }
  }

  return Array.from({ length: 12 }, (_, idx) => {
    const entry = realEntries[idx];
    if (entry) {
      return {
        id: `slot-${idx}`,
        label: entry.label,
        sublabel: entry.sublabel,
        color: STAMP_PALETTE[idx % STAMP_PALETTE.length],
        filled: true,
      };
    }
    return {
      id: `slot-empty-${idx}`,
      label: "NOT YET",
      sublabel: String(idx + 1).padStart(2, "0"),
      color: "rgba(20, 17, 15, 0.28)",
      filled: false,
    };
  });
}

/**
 * Chapter 01 ID spread matching Reference 2 + SPEC 5 fixes:
 * - Left page cream: No 01 pill, duotone portrait + Base/Program facts, giant blue name with coral shadow, MRZ box.
 * - Right page cream: "WHO I AM, STAMPED.", transit strip, 4x3 full-wrapping circular stamps (no ellipsis),
 *   and full-width serif bio paragraph below the stamp grid (HELLO tag moved cleanly out to OrnamentLayer).
 */
export function buildAboutSpread(data: StoryData): Spread {
  const devMode = isDevMode();
  const { about } = data;

  const resumeUrl = about.resumeUrl.trim();
  const resumeIsTodo = !resumeUrl || isTodo(resumeUrl);

  const rawEmail = about.email.trim().replace(/^mailto:/i, "");
  const emailIsTodo = !rawEmail || isTodo(rawEmail);

  const linkedinUrl = about.linkedinUrl.trim();
  const linkedinIsTodo = !linkedinUrl || isTodo(linkedinUrl);

  const baseField = about.fields.find((f) => f.label === "BASE");
  const programField = about.fields.find((f) => f.label === "PROGRAM");
  const slots = buildStampSlots(data);

  return {
    id: "about",
    hash: "#about",
    tabLabel: "About",
    tabColor: "#EA5242",
    left: {
      id: "about-left",
      theme: "paper",
      node: (
        <div
          className="relative flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.14) }}
        >
          {/* Top-left ID pill */}
          <div className="flex items-center justify-between">
            <span
              className="inline-flex items-center rounded-full border border-[#14110F]/25 bg-[#14110F]/[0.04] font-mono font-semibold uppercase text-[#14110F]"
              style={{
                padding: `${c(0.06)} ${c(0.15)}`,
                fontSize: c(0.145),
                letterSpacing: "0.18em",
              }}
            >
              No 01 · WHO I AM
            </span>
            <span
              className="font-mono uppercase text-[#14110F]/55"
              style={{ fontSize: c(0.135), letterSpacing: "0.14em" }}
            >
              IND · 2026
            </span>
          </div>

          {/* Portrait + real data facts right */}
          <div className="flex items-start" style={{ gap: c(0.26) }}>
            <PassportPortraitFrame
              src={about.portraitSrc}
              fallbackSrc={about.portraitFallbackSrc}
              alt={`Portrait of ${about.fullName}`}
            />

            <div className="flex min-w-0 flex-1 flex-col" style={{ gap: c(0.18) }}>
              {baseField && !isTodo(baseField.value) ? (
                <div className="border-b border-[#14110F]/14 pb-[6%]">
                  <p
                    className="font-mono uppercase text-[#14110F]/55"
                    style={{ fontSize: c(0.135), letterSpacing: "0.16em" }}
                  >
                    BASE / ORIGIN
                  </p>
                  <p
                    className="font-display uppercase text-[#275CB5]"
                    style={{ fontSize: c(0.42), lineHeight: 0.96 }}
                  >
                    {baseField.value}
                  </p>
                  <p
                    className="font-mono text-[#14110F]/72"
                    style={{ fontSize: c(0.14), marginTop: c(0.03) }}
                  >
                    from {about.fields.find((f) => f.label === "HOME")?.value}
                  </p>
                </div>
              ) : null}

              {programField && !isTodo(programField.value) ? (
                <div className="border-b border-[#14110F]/14 pb-[6%]">
                  <p
                    className="font-mono uppercase text-[#14110F]/55"
                    style={{ fontSize: c(0.135), letterSpacing: "0.16em" }}
                  >
                    PROGRAM
                  </p>
                  <p
                    className="font-display uppercase text-[#14110F]"
                    style={{ fontSize: c(0.36), lineHeight: 0.98 }}
                  >
                    {programField.value}
                  </p>
                  <p
                    className="font-mono text-[#14110F]/72"
                    style={{ fontSize: c(0.14), marginTop: c(0.03) }}
                  >
                    Full-stack Engineering
                  </p>
                </div>
              ) : null}

              {/* Interactive profile buttons */}
              <div className="flex flex-wrap items-center" style={{ gap: c(0.09) }}>
                <AboutSayHiButton email={rawEmail} emailIsTodo={emailIsTodo} />
                {!linkedinIsTodo ? (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#14110F]/25 bg-white font-mono uppercase text-[#14110F] transition-colors hover:border-[#275CB5] hover:text-[#275CB5]"
                    style={{
                      padding: `${c(0.08)} ${c(0.13)}`,
                      fontSize: c(0.135),
                      letterSpacing: "0.12em",
                    }}
                  >
                    <span>IN</span>
                    <ArrowUpRight style={{ width: c(0.15), height: c(0.15) }} aria-hidden="true" />
                  </a>
                ) : null}
                {!resumeIsTodo ? (
                  <a
                    href={resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#14110F]/25 bg-white font-mono uppercase text-[#14110F] transition-colors hover:border-[#14110F]"
                    style={{
                      padding: `${c(0.08)} ${c(0.13)}`,
                      fontSize: c(0.135),
                      letterSpacing: "0.12em",
                    }}
                  >
                    <FileText style={{ width: c(0.15), height: c(0.15) }} aria-hidden="true" />
                    <span>CV</span>
                  </a>
                ) : devMode ? (
                  <span
                    className="rounded-full border border-dashed border-[#14110F]/30 px-2 py-0.5 font-mono uppercase text-[#14110F]/55"
                    style={{ fontSize: c(0.125) }}
                  >
                    CV TODO
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Huge condensed blue name with coral offset shadow */}
          <div style={{ marginTop: c(0.04) }}>
            <h2
              className="font-display uppercase text-[#275CB5]"
              style={{
                fontSize: c(0.84),
                lineHeight: 0.88,
                letterSpacing: "-0.01em",
                textShadow: `${c(0.045)} ${c(0.045)} 0 #EA5242`,
              }}
            >
              {about.fullName}
            </h2>
            <p
              className="font-serif italic text-[#14110F]/85"
              style={{
                marginTop: c(0.09),
                fontSize: c(0.22),
                lineHeight: 1.24,
              }}
            >
              {about.oneLiner}
            </p>
          </div>

          {/* Decorative MRZ strip inside faint bordered box near bottom */}
          <div
            className="rounded-md border border-[#14110F]/14 bg-[#14110F]/[0.03]"
            style={{ padding: `${c(0.11)} ${c(0.14)}` }}
          >
            <MrzStrip
              id="about-mrz"
              fullName={about.fullName}
              issuerCode="LEG"
              className="w-full"
            />
          </div>
        </div>
      ),
    },
    right: {
      id: "about-right",
      theme: "paper",
      node: (
        <div
          className="relative flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.12) }}
        >
          {/* Headline + serif subline */}
          <div>
            <h3
              className="font-display uppercase text-[#14110F]"
              style={{
                fontSize: c(0.6),
                lineHeight: 0.9,
                letterSpacing: "-0.01em",
              }}
            >
              WHO I AM, STAMPED.
            </h3>
            <p
              className="font-serif italic text-[#14110F]/75"
              style={{ marginTop: c(0.05), fontSize: c(0.22), lineHeight: 1.24 }}
            >
              Verified community roles, cities, and focus stamps.
            </p>
          </div>

          {/* Animated Bamnod -> Bhusawal -> Pune transit strip */}
          <AboutRoutePath route={about.route} />

          {/* 4x3 enlarged circular stamps — full 3-line wrapping, zero ellipsis (SPEC 5) */}
          <div className="grid grid-cols-4" style={{ gap: c(0.12) }}>
            {slots.map((slot, idx) => (
              <div
                key={slot.id}
                className="flex aspect-square flex-col items-center justify-center rounded-full text-center"
                style={{
                  padding: c(0.09),
                  border: slot.filled
                    ? `1.5px solid ${slot.color}`
                    : "1.2px dashed rgba(20, 17, 15, 0.28)",
                  color: slot.filled ? slot.color : "rgba(20, 17, 15, 0.38)",
                  backgroundColor: slot.filled
                    ? "rgba(255, 253, 248, 0.78)"
                    : "transparent",
                  transform: `rotate(${((idx % 5) - 2) * 3}deg)`,
                }}
              >
                <span
                  className="font-mono uppercase opacity-75"
                  style={{ fontSize: c(0.09), letterSpacing: "0.08em" }}
                >
                  {slot.sublabel}
                </span>
                <span
                  className="mt-0.5 font-mono font-bold uppercase leading-[1.12] break-words"
                  style={{ fontSize: c(0.1), letterSpacing: "0.02em" }}
                >
                  {slot.label}
                </span>
              </div>
            ))}
          </div>

          {/* Full-width serif bio paragraph below the stamp grid (15-16px serif, max 5 lines) per SPEC 5 */}
          <p
            className="w-full font-serif text-[#14110F]/88 line-clamp-5"
            style={{
              fontSize: c(0.24),
              lineHeight: 1.32,
              paddingBottom: c(0.14),
            }}
          >
            {about.bio}
          </p>
        </div>
      ),
    },
  };
}

export default buildAboutSpread;
