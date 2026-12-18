import { ArrowUpRight, Mail } from "lucide-react";
import { GoldSeal, InkStamp } from "@/components/book/art";
import {
  VisitorPassportPanel,
  type PassportChapterSlot,
} from "@/components/story/VisitorPassportPanel";
import type { StoryData } from "@/data/story";
import { c } from "@/lib/story/stageUnits";
import type { Spread, StoryChapterMeta } from "@/lib/story/types";
import { isDevMode, isTodo } from "@/lib/todo";

export type { PassportChapterSlot };
export { VisitorPassportPanel };

function normalizeChapterSlots(
  chapters: readonly (PassportChapterSlot | StoryChapterMeta)[],
): PassportChapterSlot[] {
  const slots: PassportChapterSlot[] = chapters.map((ch) => ({
    id: ch.id,
    label: "tabLabel" in ch ? ch.tabLabel : ch.label,
    color: "tabColor" in ch ? ch.tabColor : ch.color,
  }));

  if (!slots.some((s) => s.id === "hello")) {
    slots.push({ id: "hello", label: "Hello", color: "#D0372A" });
  }
  return slots;
}

export function buildHelloSpread(
  data: StoryData,
  chapters: readonly (PassportChapterSlot | StoryChapterMeta)[],
  totalStampableItems = 0,
): Spread {
  const devMode = isDevMode();
  const normalizedSlots = normalizeChapterSlots(chapters);

  const rawEmail =
    typeof data.about.email === "string" ? data.about.email.trim() : "";
  const emailIsTodo = !rawEmail || isTodo(rawEmail);
  const cleanEmail = rawEmail.replace(/^mailto:/i, "").trim();

  const rawLinkedin =
    typeof data.about.linkedinUrl === "string"
      ? data.about.linkedinUrl.trim()
      : "";
  const linkedinIsTodo = !rawLinkedin || isTodo(rawLinkedin);

  const rawInstagram =
    typeof data.chapters.instagram.profileUrl === "string"
      ? data.chapters.instagram.profileUrl.trim()
      : "";
  const instagramIsTodo = !rawInstagram || isTodo(rawInstagram);

  const rawYoutube =
    typeof data.youtube.channelUrl === "string"
      ? data.youtube.channelUrl.trim()
      : "";
  const youtubeIsTodo = !rawYoutube || isTodo(rawYoutube);

  const linkRows = [
    !linkedinIsTodo
      ? {
          key: "linkedin",
          metric: String(data.chapters.linkedin.items.length || "IN"),
          caption: "field notes",
          pill: "LinkedIn",
          href: rawLinkedin,
        }
      : null,
    !instagramIsTodo
      ? {
          key: "instagram",
          metric: String(
            data.chapters.instagram.items.length +
              data.chapters.instagram.stories.length || "IG",
          ),
          caption: "stories & reels",
          pill: "Instagram",
          href: rawInstagram,
        }
      : null,
    !youtubeIsTodo
      ? {
          key: "youtube",
          metric: "1/MO",
          caption: "video cadence",
          pill: "YouTube",
          href: rawYoutube,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    metric: string;
    caption: string;
    pill: string;
    href: string;
  }>;

  return {
    id: "hello",
    hash: "#hello",
    tabLabel: "Hello",
    tabColor: "#D0372A",
    left: {
      id: "hello-left",
      theme: "paper",
      node: (
        <div
          className="flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.18) }}
        >
          <div>
            <p
              className="font-mono font-semibold uppercase text-[#14110F]/60"
              style={{ fontSize: c(0.145), letterSpacing: "0.18em" }}
            >
              No 05 · CONNECTIONS
            </p>
            <h2
              className="font-serif italic text-[#14110F]"
              style={{ marginTop: c(0.08), fontSize: c(0.42), lineHeight: 1.05 }}
            >
              Your links, by the numbers.
            </h2>
          </div>

          <div className="my-auto flex flex-col" style={{ gap: c(0.18) }}>
            {linkRows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 border-b border-[#14110F]/15 pb-[4%]"
              >
                <div className="flex items-baseline gap-2.5">
                  <span
                    className="font-display tabular-nums text-[#275CB5]"
                    style={{ fontSize: c(0.6), lineHeight: 0.9 }}
                  >
                    {row.metric}
                  </span>
                  <span
                    className="font-mono uppercase text-[#14110F]/60"
                    style={{ fontSize: c(0.135), letterSpacing: "0.12em" }}
                  >
                    {row.caption}
                  </span>
                </div>

                <a
                  href={row.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#14110F]/25 bg-[#FFFDF8] font-mono font-semibold uppercase text-[#14110F] transition-colors hover:border-[#D0372A] hover:bg-[#D0372A] hover:text-[#FFFDF8]"
                  style={{
                    padding: `${c(0.08)} ${c(0.16)}`,
                    fontSize: c(0.14),
                    letterSpacing: "0.12em",
                  }}
                >
                  <span>{row.pill}</span>
                  <ArrowUpRight style={{ width: c(0.16), height: c(0.16) }} aria-hidden="true" />
                </a>
              </div>
            ))}

            {!emailIsTodo ? (
              <a
                href={`mailto:${cleanEmail}`}
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#14110F] font-mono uppercase text-[#FFFDF8] transition-colors hover:bg-[#D0372A]"
                style={{
                  padding: `${c(0.09)} ${c(0.18)}`,
                  fontSize: c(0.14),
                  letterSpacing: "0.14em",
                }}
              >
                <Mail style={{ width: c(0.16), height: c(0.16) }} aria-hidden="true" />
                <span>Email Mohit</span>
              </a>
            ) : devMode ? (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-[#14110F]/30 px-2.5 py-1 font-mono text-[10px] uppercase text-[#14110F]/55">
                Email: TODO
              </span>
            ) : null}
          </div>

          <div
            className="flex items-center justify-between border-t border-[#14110F]/15 pt-[4%] font-mono text-[#14110F]/65"
            style={{ fontSize: c(0.135), letterSpacing: "0.12em" }}
          >
            <span>ISSUED · PUNE / BHUSAWAL</span>
            <span>LEGACY 2026</span>
          </div>
        </div>
      ),
    },
    right: {
      id: "hello-right",
      theme: "paper",
      node: (
        <div
          className="flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.15) }}
        >
          <div className="border-b border-[#14110F]/25 pb-[5%]">
            <h3
              className="font-display uppercase text-[#D0372A]"
              style={{
                fontSize: c(1.22),
                lineHeight: 0.85,
                letterSpacing: "-0.02em",
              }}
            >
              SAY HI.
            </h3>
            <p
              className="font-serif italic text-[#14110F]/80"
              style={{ marginTop: c(0.09), fontSize: c(0.22) }}
            >
              Thanks for flipping through the archive.
            </p>
          </div>

          <VisitorPassportPanel
            chapters={normalizedSlots}
            totalStampableItems={totalStampableItems}
            compact
          />

          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <InkStamp
              id="hello-exit-2026"
              text="EXIT 2026 - CLEARED"
              color="#14110F"
              className="h-auto w-[140px]"
            />

            <GoldSeal
              id="hello-seal"
              text="PEOPLE'S PICK"
              className="h-16 w-16 shrink-0"
            />
          </div>
        </div>
      ),
    },
  };
}

export default buildHelloSpread;
