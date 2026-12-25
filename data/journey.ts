import type { Chapter } from "@/types/journey";

export const journeyChapters: readonly Chapter[] = [
  {
    id: "origin",
    number: "01",
    kind: "origin",
    eyebrow: "Where it started",
    title: "TODO",
    accentWord: "",
    story: "TODO",
    chips: [],
    photos: [],
    stickers: ["camera", "star"],
  },
  {
    id: "learning",
    number: "02",
    kind: "learning",
    eyebrow: "First lines of code",
    title: "TODO",
    accentWord: "",
    story: "TODO",
    chips: [],
    photos: [],
    stickers: ["laptop", "star"],
  },
  {
    id: "communities",
    number: "03",
    kind: "communities",
    eyebrow: "Finding my people",
    title: "Learning in public",
    accentWord: "public",
    story:
      "I am a Google Student Ambassador, a member of GDG and a Postman Student Expert.",
    chips: ["Google Student Ambassador", "GDG", "Postman Student Expert"],
    photos: [],
    stickers: ["mic", "badge"],
  },
  {
    id: "building",
    number: "04",
    kind: "building",
    eyebrow: "Building things",
    title: "Ideas that shipped",
    accentWord: "shipped",
    story:
      "From GrabIt, a peer-to-peer rental marketplace, and an AI-assisted GST compliance platform to Uplog and OmniStore — a Windows desktop storage manager built for a hackathon with Python and PySide6.",
    chips: ["GrabIt", "GST platform", "Uplog", "OmniStore"],
    photos: [
      {
        src: "/projects/grabit-1.svg",
        alt: "GrabIt rental marketplace discovery screen",
        caption: "GrabIt · Rental marketplace",
        ratio: "landscape",
        rotate: -4,
      },
      {
        src: "/projects/gst-platform-1.svg",
        alt: "GST platform compliance dashboard preview",
        caption: "GST platform · AI compliance",
        ratio: "landscape",
        rotate: 3,
      },
      {
        src: "/projects/omnistore-1.svg",
        alt: "OmniStore Windows desktop storage overview",
        caption: "OmniStore · Python & PySide6",
        ratio: "landscape",
        rotate: -2,
      },
    ],
    stickers: ["rocket", "laptop"],
  },
  {
    id: "now",
    number: "05",
    kind: "now",
    eyebrow: "Right now",
    title: "Still building",
    accentWord: "building",
    story:
      "I am a B.Tech Computer Science student, looking for an internship where I can ship real work.",
    chips: ["Open to internships"],
    photos: [],
    stickers: ["pin", "rocket"],
  },
] as const;

export default journeyChapters;
