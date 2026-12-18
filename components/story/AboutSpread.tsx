import {
  AboutQuickLinks,
  AboutRightPlayground,
  AboutSpecCard,
  PassportPortraitFrame,
  type AboutProjectCardData,
  type AboutQuickLinkItem,
} from "@/components/story/AboutClient";
import { projects } from "@/data/projects";
import { siteData, socials } from "@/data/site";
import type { StoryData } from "@/data/story";
import { c } from "@/lib/story/stageUnits";
import type { Spread } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export interface AboutSpreadMeta {
  projectsCount?: number;
  skillsCount?: number;
}

/**
 * Chapter 01 ID spread matching the uploaded About blueprint:
 * - Left page cream: top badge `01 ABOUT THE BUILDER`, taped Polaroid portrait,
 *   handwritten `Hi, I'm Mohit` + tall condensed blue `MOHIT FEGADE` with coral offset shadow,
 *   bordered role pill, white rounded spec card (ROLE / ORIGIN / MISSION / STACK & TOOLS), and single MRZ strip.
 * - Right page cream: multi-color `ABOUT MOHIT / FEGADE.` header + burst rays + subline,
 *   interactive lined `THE VISION:` note with paperclip + 3 interactive circular seals,
 *   `CORE VALUES` 3-card strip + interactive pink `HELLO` sticker overlapping Card 03.
 */
export function buildAboutSpread(
  data: StoryData,
  meta: AboutSpreadMeta = {},
): Spread {
  const { about } = data;
  const projectsCount = meta.projectsCount ?? projects.length;

  const resumeUrl = about.resumeUrl.trim();
  const resumeIsTodo = !resumeUrl || isTodo(resumeUrl);
  const effectiveResumeUrl = resumeIsTodo ? siteData.resume.path : resumeUrl;

  const rawEmail = about.email.trim().replace(/^mailto:/i, "");
  const emailIsTodo = !rawEmail || isTodo(rawEmail);
  const effectiveEmail = emailIsTodo
    ? socials.email.replace(/^mailto:/i, "")
    : rawEmail;

  const linkedinUrl = about.linkedinUrl.trim();
  const linkedinIsTodo = !linkedinUrl || isTodo(linkedinUrl);
  const effectiveLinkedinUrl = linkedinIsTodo ? socials.linkedin : linkedinUrl;
  let linkedinSubtitle = "/in/mohitfegade777";
  try {
    const parsed = new URL(effectiveLinkedinUrl);
    const cleaned = parsed.pathname.replace(/\/+$/, "");
    if (cleaned) linkedinSubtitle = cleaned;
  } catch {
    // Keep fallback path text
  }

  let githubSubtitle = "github.com/Mohitfegade";
  try {
    const parsed = new URL(socials.github);
    githubSubtitle = `${parsed.hostname}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    // Keep fallback display URL
  }

  const quickLinks: AboutQuickLinkItem[] = [
    {
      id: "resume",
      label: "RESUME",
      href: effectiveResumeUrl,
      external: true,
    },
    {
      id: "github",
      label: "GITHUB",
      subtitle: githubSubtitle,
      href: socials.github,
      external: true,
    },
    {
      id: "linkedin",
      label: "LINKEDIN",
      subtitle: linkedinSubtitle,
      href: effectiveLinkedinUrl,
      external: true,
    },
    {
      id: "email",
      label: "EMAIL",
      subtitle: effectiveEmail,
      href: `mailto:${effectiveEmail}`,
      external: false,
    },
  ];

  const featuredProjects: AboutProjectCardData[] = projects
    .slice(0, 3)
    .map((p) => {
      const cleanStack = p.stack.filter((item) => !isTodo(item));
      const cleanStatus = p.status && !isTodo(p.status) ? p.status : undefined;
      return {
        id: p.id,
        name: p.name,
        oneLiner: p.oneLiner,
        stackLabel:
          cleanStack.length > 0 ? cleanStack.join(" · ") : cleanStatus,
        liveUrl:
          p.links.live && !isTodo(p.links.live) ? p.links.live : undefined,
        githubUrl:
          p.links.github && !isTodo(p.links.github)
            ? p.links.github
            : undefined,
      };
    });

  const homeField = about.fields.find((f) => f.label === "HOME");
  const baseField = about.fields.find((f) => f.label === "BASE");
  const programField = about.fields.find((f) => f.label === "PROGRAM");
  const focusField = about.fields.find((f) => f.label === "FOCUS");

  const firstName = about.fullName.split(" ")[0] || "Mohit";
  const roleSummary =
    programField && !isTodo(programField.value)
      ? `${programField.value} · Full-stack Builder`
      : "Student & Full-stack Builder";

  const originSummary =
    baseField && !isTodo(baseField.value)
      ? homeField && !isTodo(homeField.value)
        ? `${baseField.value}, India (from Bhusawal)`
        : `${baseField.value}, India`
      : "India";

  const missionSummary =
    focusField && !isTodo(focusField.value)
      ? `${focusField.value}, hackathons & shipping one YouTube video a month.`
      : "Full-stack development, hackathons & building in public.";

  const availabilitySummary =
    baseField && !isTodo(baseField.value)
      ? `${siteData.availability} · ${baseField.value}`
      : siteData.availability;

  const communitiesSummary = about.roles
    .map((r) => r.replace(/\s*-\s*member/i, ""))
    .join(" · ");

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
          style={{ gap: c(0.1) }}
        >
          {/* Top-left ID badge */}
          <div className="flex items-center" style={{ gap: c(0.12) }}>
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-[#14110F] font-mono font-bold uppercase text-[#FFFDF8]"
              style={{
                padding: `${c(0.04)} ${c(0.11)}`,
                fontSize: c(0.12),
                letterSpacing: "0.08em",
              }}
            >
              <span
                aria-hidden="true"
                className="inline-block rounded-xs bg-[#FFFDF8]"
                style={{ width: c(0.09), height: c(0.09) }}
              />
              01
            </span>
            <span
              className="font-mono font-medium uppercase text-[#14110F]/70"
              style={{ fontSize: c(0.135), letterSpacing: "0.16em" }}
            >
              ABOUT THE BUILDER
            </span>
          </div>

          {/* 2-Column Top Section: Taped Polaroid Portrait (Left) + 4 Stacked CTA Pills (Right) */}
          <div
            className="flex w-full items-center"
            style={{ gap: c(0.22), paddingTop: c(0.02) }}
          >
            <PassportPortraitFrame
              src={about.portraitSrc}
              fallbackSrc={about.portraitFallbackSrc}
              alt={`Portrait of ${about.fullName}`}
              caption="MOHIT · PUNE, IN"
              widthC={2.36}
              centered={false}
            />
            <AboutQuickLinks links={quickLinks} />
          </div>

          {/* Greeting + tall high-font display name + subtitle pill */}
          <div className="flex flex-col items-center text-center">
            <p
              className="font-hand font-semibold text-[#275CB5]"
              style={{ fontSize: c(0.305), lineHeight: 1, marginBottom: c(0.02) }}
            >
              Hi, I&apos;m {firstName}
            </p>
            <h2
              className="font-display uppercase text-[#275CB5]"
              style={{
                fontSize: c(0.84),
                lineHeight: 0.88,
                marginTop: c(0.03),
                letterSpacing: "0.005em",
                transform: "scaleY(1.13)",
                transformOrigin: "center bottom",
                textShadow: `${c(0.032)} ${c(0.034)} 0 #F48FB1`,
              }}
            >
              {about.fullName}
            </h2>
            <div
              className="inline-flex items-center rounded-full border border-[#14110F]/22 bg-[#FFFDF8] font-mono font-semibold uppercase text-[#14110F] shadow-[0_2px_4px_rgba(20,17,15,0.1)]"
              style={{
                marginTop: c(0.11),
                padding: `${c(0.048)} ${c(0.2)}`,
                fontSize: c(0.122),
                letterSpacing: "0.1em",
              }}
            >
              B.TECH CSE • FULL-STACK BUILDER • PUNE
            </div>
          </div>

          {/* Rounded white spec table anchored at bottom of left page (no MRZ strip) */}
          <AboutSpecCard
            roleText={roleSummary}
            availabilityText={availabilitySummary}
            communitiesText={communitiesSummary}
            originText={originSummary}
            missionText={missionSummary}
          />
        </div>
      ),
    },
    right: {
      id: "about-right",
      theme: "paper",
      node: (
        <AboutRightPlayground
          bio={about.bio}
          oneLiner={about.oneLiner}
          fullName={about.fullName}
          route={about.route}
          roles={about.roles}
          projectsCount={projectsCount}
          featuredProjects={featuredProjects}
          email={effectiveEmail}
          emailIsTodo={false}
          linkedinUrl={effectiveLinkedinUrl}
          linkedinIsTodo={false}
          resumeUrl={effectiveResumeUrl}
          resumeIsTodo={false}
        />
      ),
    },
  };
}

export default buildAboutSpread;
