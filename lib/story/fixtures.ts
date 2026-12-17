import type { RoadmapItem } from "@/data/roadmap";
import type { StoryData } from "@/data/story";
import type { StampInfo, StoryItem } from "@/lib/story/types";

function makeSvgCover(title: string, bg: string, fg: string): string {
  const safeTitle = title.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'><rect width='640' height='360' fill='${bg}'/><rect x='18' y='18' width='604' height='324' rx='18' fill='none' stroke='${fg}' stroke-width='3' stroke-dasharray='8 6' opacity='0.55'/><text x='320' y='162' text-anchor='middle' fill='${fg}' font-family='monospace' font-size='16' letter-spacing='4'>[DEV FIXTURE]</text><text x='320' y='204' text-anchor='middle' fill='${fg}' font-family='sans-serif' font-size='26' font-weight='700'>${safeTitle}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const FIXTURE_STORY_DATA: StoryData = {
  siteUrl: "TODO",
  about: {
    fullName: "Sample Builder",
    tagline: "Build Your Legacy",
    portraitSrc: "/portrait-fallback.svg",
    portraitFallbackSrc: "/portrait-fallback.svg",
    oneLiner:
      "[DEV FIXTURE] Computer Science student building full-stack products.",
    bio: "[DEV FIXTURE] Sample biography for previewing the Legacy Passport ID spread offline with zero live data dependencies.",
    fields: [
      { label: "HOME", value: "Origin City" },
      { label: "BASE", value: "Campus City" },
      { label: "PROGRAM", value: "B.Tech CSE, 2nd year" },
      { label: "FOCUS", value: "Full-stack development" },
    ],
    roles: [
      "Campus Ambassador",
      "Community Member",
      "API Student Expert",
    ],
    route: ["Origin Town", "Transit Hub", "Campus City"],
    resumeUrl: "#fixture-resume",
    email: "fixture@example.invalid",
    linkedinUrl: "https://example.invalid/in/fixture",
  },
  youtube: {
    channelId: "UC_FIXTURE_CHANNEL",
    handle: "@fixturebuilder",
    channelUrl: "https://example.invalid/@fixturebuilder",
    pinnedVideoIds: ["dQw4w9WgXcQ"],
    manualItems: [],
  },
  chapters: {
    youtube: {
      note: "[DEV FIXTURE] Monthly developer dispatches and build logs.",
    },
    instagram: {
      handle: "@fixturebuilder",
      profileUrl: "https://example.invalid/ig/fixturebuilder",
      note: "[DEV FIXTURE] Short reels and highlight stories.",
      items: [
        {
          id: "fix-ig-reel-1",
          platform: "instagram",
          kind: "reel",
          title: "[DEV FIXTURE] Hackathon Desk Setup",
          coverSrc: makeSvgCover("Reel 01", "#CC3271", "#FFFDF8"),
          url: "https://example.invalid/reel/1",
        },
        {
          id: "fix-ig-reel-2",
          platform: "instagram",
          kind: "reel",
          title: "[DEV FIXTURE] Demo Day Clip",
          coverSrc: makeSvgCover("Reel 02", "#14110F", "#FF6A13"),
          url: "https://example.invalid/reel/2",
        },
        {
          id: "fix-ig-reel-3",
          platform: "instagram",
          kind: "reel",
          title: "[DEV FIXTURE] Late Night Build",
          coverSrc: makeSvgCover("Reel 03", "#2458B8", "#FFFDF8"),
          url: "https://example.invalid/reel/3",
        },
      ],
      stories: [
        {
          id: "fix-story-campus",
          title: "Campus",
          coverSrc: makeSvgCover("Campus Story", "#FF6A13", "#14110F"),
          frames: [
            {
              id: "fix-frame-1",
              type: "image",
              src: makeSvgCover("Campus Frame 1", "#FF6A13", "#14110F"),
              caption: "[DEV FIXTURE] Morning coffee before lab.",
              durationMs: 4000,
            },
            {
              id: "fix-frame-2",
              type: "image",
              src: makeSvgCover("Campus Frame 2", "#14110F", "#FFFDF8"),
              caption: "[DEV FIXTURE] Shipping prototype v1.",
              durationMs: 4000,
            },
          ],
        },
        {
          id: "fix-story-meetup",
          title: "Meetup",
          coverSrc: makeSvgCover("Meetup Story", "#2458B8", "#FFFDF8"),
          frames: [
            {
              id: "fix-frame-3",
              type: "image",
              src: makeSvgCover("Meetup Frame", "#2458B8", "#FFFDF8"),
              caption: "[DEV FIXTURE] Community lightning talk.",
              durationMs: 4000,
            },
          ],
        },
      ],
    },
    linkedin: {
      profileUrl: "https://example.invalid/in/fixture",
      note: "[DEV FIXTURE] Sample posts and event dispatches.",
      items: [
        {
          id: "fix-li-1",
          platform: "linkedin",
          kind: "post",
          title: "[DEV FIXTURE] Campus Pitch Finals",
          topic: "Pitch",
          dateISO: "2026-08-12",
          coverSrc: makeSvgCover("LinkedIn 01", "#2458B8", "#FFFDF8"),
          url: "https://example.invalid/post/1",
          excerpt:
            "[DEV FIXTURE] Sample post excerpt describing a student pitch event and product validation lessons.",
        },
        {
          id: "fix-li-2",
          platform: "linkedin",
          kind: "post",
          title: "[DEV FIXTURE] Weekend Hackathon Sprint",
          topic: "Hackathon",
          dateISO: "2026-09-20",
          coverSrc: makeSvgCover("LinkedIn 02", "#14110F", "#FF6A13"),
          url: "https://example.invalid/post/2",
          excerpt:
            "[DEV FIXTURE] Sample post excerpt covering team collaboration and shipping a working demo in 24 hours.",
        },
      ],
    },
  },
};

export const FIXTURE_YOUTUBE_ITEMS: StoryItem[] = [
  {
    id: "fix-yt-1",
    platform: "youtube",
    kind: "video",
    title: "[DEV FIXTURE] Building a Full-Stack Marketplace",
    coverSrc: makeSvgCover("YouTube 01", "#D0372A", "#FFFDF8"),
    url: "https://example.invalid/watch?v=fixture1",
    videoId: "dQw4w9WgXcQ",
    dateISO: "2026-10-01T10:00:00Z",
    durationLabel: "8:14",
    pinned: true,
  },
  {
    id: "fix-yt-2",
    platform: "youtube",
    kind: "video",
    title: "[DEV FIXTURE] Second-Year CS Routine",
    coverSrc: makeSvgCover("YouTube 02", "#14110F", "#FFFDF8"),
    url: "https://example.invalid/watch?v=fixture2",
    videoId: "dQw4w9WgXcQ",
    dateISO: "2026-09-01T10:00:00Z",
    durationLabel: "6:42",
  },
  {
    id: "fix-yt-3",
    platform: "youtube",
    kind: "video",
    title: "[DEV FIXTURE] Hackathon Weekend Recap",
    coverSrc: makeSvgCover("YouTube 03", "#FF6A13", "#14110F"),
    url: "https://example.invalid/watch?v=fixture3",
    videoId: "dQw4w9WgXcQ",
    dateISO: "2026-08-01T10:00:00Z",
    durationLabel: "5:08",
  },
];

export const FIXTURE_ROADMAP_ITEMS: readonly RoadmapItem[] = [
  {
    id: "fix-roadmap-1",
    title: "[DEV FIXTURE] Shipped Sample Dispatch",
    dateLabel: "15 Dec 2026",
    kind: "plan",
    videoId: "dQw4w9WgXcQ",
  },
  {
    id: "fix-roadmap-2",
    title: "[DEV FIXTURE] Upcoming Monthly Vlog",
    dateLabel: "15 Jan 2027",
    kind: "vlog",
  },
  {
    id: "fix-roadmap-3",
    title: "[DEV FIXTURE] Upcoming Book Notes",
    dateLabel: "30 Jan 2027",
    kind: "book",
  },
];

export const FIXTURE_INITIAL_STAMPS: Record<string, StampInfo> = {
  "fix-yt-1": { count: 4, mine: false },
  "fix-yt-2": { count: 1, mine: false },
  "fix-ig-reel-1": { count: 3, mine: false },
  "fix-li-1": { count: 5, mine: true },
};
