import type { Project, ProjectWithCompat } from "@/lib/projects/types";

/**
 * Seeded portfolio projects — ONLY verified facts from the user prompt.
 * Unknown fields stay "TODO" and their UI is hidden in production.
 */
export const projectEntries: Project[] = [
  {
    slug: "precious",
    title: "Precious",
    tagline: "Share moments, not things.",
    blurb:
      "Interactive digital gift pages with photos, messages, music and scratch-to-reveal cards.",
    dateLabel: "TODO",
    status: "live",
    coverSrc: "/projects/precious/cover.webp",
    role: "TODO",
    team: "TODO",
    duration: "TODO",
    stack: [
      "Next.js 14",
      "TypeScript",
      "Tailwind CSS",
      "Framer Motion",
      "GSAP",
      "Supabase",
      "Razorpay",
      "Google Gemini",
      "Claude",
    ],
    links: {
      live: "https://precious.preciousofficial-co.workers.dev/",
      github: "https://github.com/Mohitfegade/Precious",
      caseStudy: "TODO",
    },
    overview: {
      problem: "A traditional greeting card gets tucked into a drawer.",
      solution:
        "Precious lets anyone design an interactive, animated surprise page with personalized messages, photo galleries, background music and scratch-to-reveal cards.",
    },
    features: [
      "Scratch-to-reveal foil cards that uncover photos and personal notes",
      "Background music paired with the story",
      "Photo gallery layouts for mobile and desktop (masonry, staggered, carousel)",
      "Occasion themes for birthdays, anniversaries, Rakhi, farewells and graduations",
      "AI message suggestions based on relationship, occasion and tone",
      "Razorpay checkout with server-side signature verification for premium themes",
    ],
    gallery: [
      {
        src: "/projects/precious/gallery/shot-1.webp",
        alt: "Precious landing page, Gift Pages People Love occasion cards carousel",
      },
      {
        src: "/projects/precious/gallery/shot-2.webp",
        alt: "Precious landing page, What People Are Saying testimonials carousel",
      },
      {
        src: "/projects/precious/gallery/shot-3.webp",
        alt: "Precious landing page, pricing section preview",
      },
    ],
    architectureSrc: "TODO",
    challenges: "TODO",
  },
  {
    slug: "gst-saathi",
    title: "GST Saathi",
    tagline: "GST paperwork, sorted before the deadline.",
    blurb:
      "GST platform that reads purchase bills and matches them to GSTR-2B for accountants.",
    dateLabel: "TODO",
    status: "live",
    coverSrc: "/projects/gst-saathi/cover.webp",
    role: "TODO",
    team: "TODO",
    duration: "TODO",
    stack: ["Next.js 16", "TypeScript", "Supabase", "Vitest"],
    links: {
      live: "https://cagent-dusky.vercel.app/",
      github: "https://github.com/Mohitfegade/CAgent",
      caseStudy: "TODO",
    },
    overview: {
      problem:
        "Small shops keep their purchase bills on paper and WhatsApp, and a supplier's missed or wrong invoice can silently block the buyer's input tax credit.",
      solution:
        "Clients upload purchase bills; the app extracts the details, checks GSTIN and tax math, and matches them against GSTR-2B so accountants see which credits are at risk. A person approves every decision and files on the GST portal.",
    },
    features: [
      "A simple upload link per client for bill photos and PDFs",
      "Bill details extracted and tax math checked, with unclear items flagged for review",
      "Matching against imported GSTR-2B JSON or CSV, showing rupees of input tax credit at risk",
      "Near-match detection for rounding differences, invoice-number typos and adjacent-period reporting",
      "Rule citations and tracking of the 14th GSTR-2B cut-off",
      "Human approval on every decision; nothing is filed automatically",
    ],
    gallery: [
      {
        src: "/projects/gst-saathi/gallery/shot-1.webp",
        alt: "GST Saathi landing page, late fee highlights and how-it-works section",
      },
      {
        src: "/projects/gst-saathi/gallery/shot-2.webp",
        alt: "GST Saathi landing page, four-step workflow and bill check cards",
      },
      {
        src: "/projects/gst-saathi/gallery/shot-3.webp",
        alt: "GST Saathi landing page, near-matches, rule citations, and accountant/shop-owner comparison",
      },
    ],
    architectureSrc: "TODO",
    challenges: "TODO",
  },
  {
    slug: "snake-game",
    title: "Snake Game",
    tagline: "The classic Snake game, in the browser.",
    blurb:
      "Classic Snake in the browser with live score, timer and high-score tracking.",
    dateLabel: "TODO",
    status: "live",
    coverSrc: "/projects/snake-game/cover.webp",
    role: "TODO",
    team: "TODO",
    duration: "TODO",
    stack: ["TODO"],
    links: {
      live: "https://snake-game-five-phi-19.vercel.app/",
      github: "TODO",
      caseStudy: "TODO",
    },
    overview: {
      problem: "TODO",
      solution:
        "A browser version of Snake with start and restart controls, a live score and timer, and high-score tracking.",
    },
    features: ["Live score, timer and high score", "Start and restart controls"],
    gallery: [],
    architectureSrc: "TODO",
    challenges: "TODO",
  },
];

const ACCENT_COLORS = ["#FF6A13", "#2B6CB0", "#3DDC84"] as const;

/**
 * Compatibility export keeping read-only Story (`AboutSpread.tsx`) and
 * Skills (`lib/skillProjects.ts`) consumers working untouched.
 */
export const projects: ProjectWithCompat[] = projectEntries.map((p, idx) => ({
  ...p,
  id: p.slug,
  name: p.title,
  oneLiner: p.tagline,
  color: ACCENT_COLORS[idx % ACCENT_COLORS.length],
}));

export default projects;
