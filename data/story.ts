import type { StoryHighlight, StoryItem } from "@/lib/story/types";

export type { StoryHighlight };

export interface StoryAboutField {
  label: string;
  value: string;
}

export interface StoryData {
  siteUrl: string;
  about: {
    fullName: string;
    tagline: string;
    portraitSrc: string;
    portraitFallbackSrc: string;
    oneLiner: string;
    bio: string;
    fields: StoryAboutField[];
    roles: string[];
    route: string[];
    resumeUrl: string;
    email: string;
    linkedinUrl: string;
  };
  youtube: {
    channelId: string;
    handle: string;
    channelUrl: string;
    pinnedVideoIds: string[];
    manualItems: StoryItem[];
  };
  chapters: {
    youtube: {
      note: string;
    };
    instagram: {
      handle: string;
      profileUrl: string;
      note: string;
      items: StoryItem[];
      stories: StoryHighlight[];
    };
    linkedin: {
      profileUrl: string;
      note: string;
      items: StoryItem[];
    };
  };
}

export const storyData: StoryData = {
  siteUrl: "TODO",
  about: {
    fullName: "Mohit Fegade",
    tagline: "Build Your Legacy",
    portraitSrc: "/portrait.png",
    portraitFallbackSrc: "/portrait-fallback.svg",
    // DRAFT copy — uses only user-provided facts; refine before launch
    oneLiner:
      "[DRAFT] Second-year B.Tech CSE student in Pune building full-stack products.",
    // DRAFT copy — uses only user-provided facts; refine before launch
    bio: "[DRAFT] I'm Mohit, a second-year B.Tech CSE student based in Pune, originally from Bhusawal. I focus on full-stack development, build toward an internship, and document my journey with one YouTube video a month.",
    fields: [
      { label: "HOME", value: "Bhusawal, Jalgaon, Maharashtra" },
      { label: "BASE", value: "Pune" },
      { label: "PROGRAM", value: "B.Tech CSE, 2nd year" },
      { label: "FOCUS", value: "Full-stack development" },
    ],
    roles: [
      "Google Student Ambassador",
      "GDG Pune - member",
      "Postman Student Expert",
    ],
    route: ["Bamnod village", "Bhusawal", "Pune"],
    resumeUrl: "TODO",
    email: "TODO",
    linkedinUrl: "https://www.linkedin.com/in/mohitfegade777/",
  },
  youtube: {
    channelId: "UCJfwbdCkuQmvSDckCjIq-gw",
    handle: "@mohitfegadeofficial",
    channelUrl: "https://www.youtube.com/@mohitfegadeofficial",
    pinnedVideoIds: [] as string[],
    manualItems: [] as StoryItem[],
  },
  chapters: {
    youtube: {
      // DRAFT copy — refine before launch
      note: "[DRAFT] Shipping one video a month — projects, college life, and what I am learning.",
    },
    instagram: {
      handle: "@mohitfegadeofficial",
      profileUrl:
        "https://www.instagram.com/mohitfegadeofficial?igsh=NjFxYnl0eWdmMXpr",
      // DRAFT copy — refine before launch
      note: "[DRAFT] Short reels and behind-the-scenes stories.",
      items: [] as StoryItem[],
      stories: [] as StoryHighlight[],
    },
    linkedin: {
      profileUrl: "https://www.linkedin.com/in/mohitfegade777/",
      // DRAFT copy — refine before launch
      note: "[DRAFT] Hackathons, pitches, community meetups, and what each experience taught me.",
      items: [
        {
          id: "li-ennovatex-grabit",
          platform: "linkedin",
          kind: "post",
          title: "Top 10 at ENNOVATE'X 2026 — Grabit",
          topic: "Startup Pitch",
          coverSrc: "/BookImg/EnnovatexGrabit.jpg",
          url: "https://www.linkedin.com/in/mohitfegade777/",
          excerpt:
            "Pitched my startup idea, Grabit, at ENNOVATE'X 2026, competing against 200+ participants and securing a Top 10 position. Despite stage fear and the pressure of pitching, I stepped up to present my vision of building India's first trusted P2P camera rental marketplace. This experience strengthened my confidence, validated the problem we aim to solve, and taught me valuable lessons about entrepreneurship, storytelling, and believing in an idea.",
        },
        {
          id: "li-flytbase-hackathon",
          platform: "linkedin",
          kind: "post",
          title: "AI & Computer Vision Hackathon at FlytBase",
          topic: "AI & CV",
          coverSrc: "/BookImg/FlytBase1.jpg",
          url: "https://www.linkedin.com/in/mohitfegade777/",
          excerpt:
            "Participated in a hackathon at FlytBase, where I worked on a real-world AI and Computer Vision problem focused on traffic analysis. Explored vehicle detection and classification, multi-object tracking, trajectory visualization, and real-time video processing. The experience gave me valuable exposure to a professional engineering environment, hands-on problem-solving, and collaboration. It strengthened my interest in AI, Computer Vision, and building solutions for real-world challenges.",
        },
        {
          id: "li-aws-future-builders",
          platform: "linkedin",
          kind: "post",
          title: "AWS Builder Center: Future Builders Connect",
          topic: "Community",
          dateISO: "2026-09-19",
          coverSrc: "/BookImg/AWS1.jpg",
          url: "https://www.linkedin.com/in/mohitfegade777/",
          excerpt:
            "Attended AWS Builder Center: Future Builders Connect at Messe Global Convention Center, Pune, on 19 September. Explored the AWS community, learned about cloud technologies, and connected with fellow tech enthusiasts. Participated in interactive Builder Challenges like Giant Jenga, Human Claw, and Tetris, winning some exciting goodies along the way. A fun experience combining learning, networking, and hands-on activities.",
        },
        {
          id: "li-hacktoberfest-gemma4",
          platform: "linkedin",
          kind: "post",
          title: "Best Use of Gemma 4 — Winter Research Desk",
          topic: "Hackathon Win",
          coverSrc: "/BookImg/hacktoberfest1.jpg",
          url: "https://www.linkedin.com/in/mohitfegade777/",
          excerpt:
            "Won the Best Use of Gemma 4 award at Hacktoberfest Hack Day Pune, held at DY Patil, Pimpri. Collaborated with a team to build Winter Research Desk, a platform that helps students discover research internships, explore labs, draft outreach emails, and track applications. This experience strengthened my skills in collaborative development, AI integration, and building practical solutions for student needs.",
        },
      ],
    },
  },
};

/** Returns all curated story item IDs across chapters for stamp validation. */
export function getAllStoryItemIds(): string[] {
  const ids = [
    ...storyData.youtube.manualItems.map((item) => item.id),
    ...storyData.chapters.instagram.items.map((item) => item.id),
    ...storyData.chapters.linkedin.items.map((item) => item.id),
  ];
  return Array.from(new Set(ids));
}

export default storyData;
