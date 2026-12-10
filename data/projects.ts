import type { Project } from "@/types/work";

export const SCENE_VIEWBOX = {
  width: 1600,
  height: 700,
  laneMinY: 520,
  laneMaxY: 640,
} as const;

export const TOWN_PALETTE = {
  bg: "#FAF7F2",
  cream: "#FFFDF8",
  ink: "#14110F",
  accent: "#FF6A13",
  grayLight: "#E9E3DA",
  grayMid: "#D8D0C4",
  grayDark: "#BDB3A5",
  terracotta: "#C9795A",
  terracottaShadow: "#B06346",
  sage: "#A9B8A0",
  sageShadow: "#91A387",
  deepSage: "#7E9275",
  deepSageShadow: "#687B60",
  dustyBlue: "#9DB1C3",
  dustyBlueShadow: "#8399AE",
  mustard: "#E0B25A",
  mustardShadow: "#C69A44",
  blush: "#E8C4B0",
  blushShadow: "#D1AA94",
} as const;

export const projects: Project[] = [
  {
    id: "grabit",
    name: "GrabIt",
    oneLiner: "Peer-to-peer rental marketplace",
    description:
      "TODO: Add full GrabIt project description covering borrower/lender flows, trust & listing mechanics, and key engineering outcomes.",
    role: "TODO: Role (e.g. Full-stack Developer)",
    stack: [
      "TODO: Frontend stack",
      "TODO: Backend stack",
      "TODO: Database / Auth",
    ],
    // TODO: Uncomment and populate live / github URLs when ready (empty links hide action buttons in ProjectDrawer).
    links: {
      // live: "https://grabit.example.com",
      // github: "https://github.com/mohit/grabit",
    },
    status: "TODO: Status (e.g. Live / In Progress)",
    color: "#FF6A13",
    building: {
      type: "shop",
      x: 230,
      doorX: 230,
    },
    character: {
      sprite: "/characters/student-1.png",
      placeholderSprite: "/characters/placeholder-1.svg",
      laptopAnchor: { x: 64, y: 58 },
      size: { width: 110, height: 165 },
    },
    screenshots: [
      {
        src: "/projects/grabit-1.svg",
        alt: "GrabIt rental marketplace discovery screen",
        caption: "TODO: Add caption for GrabIt discovery screen",
      },
      {
        src: "/projects/grabit-2.svg",
        alt: "GrabIt item detail and rental booking view",
        caption: "TODO: Add caption for GrabIt booking screen",
      },
    ],
  },
  {
    id: "gst-platform",
    name: "GST platform",
    oneLiner: "AI-assisted GST compliance for micro enterprises and accountants",
    description:
      "TODO: Add full GST platform description covering AI-assisted filing workflows, invoice reconciliation, and micro-enterprise usability.",
    role: "TODO: Role (e.g. Full-stack / AI Engineer)",
    stack: [
      "TODO: Frontend stack",
      "TODO: Backend / API",
      "TODO: AI / LLM layer",
    ],
    // TODO: Uncomment and populate live / github URLs when ready.
    links: {
      // live: "https://gst-platform.example.com",
      // github: "https://github.com/mohit/gst-platform",
    },
    status: "TODO: Status (e.g. Beta / In Development)",
    color: "#2B6CB0",
    building: {
      type: "office",
      x: 600,
      doorX: 600,
    },
    character: {
      sprite: "/characters/student-2.png",
      placeholderSprite: "/characters/placeholder-2.svg",
      laptopAnchor: { x: 62, y: 57 },
      size: { width: 110, height: 165 },
    },
    screenshots: [
      {
        src: "/projects/gst-platform-1.svg",
        alt: "GST platform compliance dashboard preview",
        caption: "TODO: Add caption for GST platform dashboard",
      },
      {
        src: "/projects/gst-platform-2.svg",
        alt: "GST platform AI invoice assistant preview",
        caption: "TODO: Add caption for GST platform AI assistant",
      },
    ],
  },
  {
    id: "uplog",
    name: "Uplog",
    oneLiner: "Community platform to publicly document real-life journeys",
    description:
      "TODO: Add full Uplog description covering public progress logs, community engagement, and MERN architecture highlights.",
    role: "TODO: Role (e.g. Full-stack Developer)",
    stack: ["MongoDB", "Express", "React", "Node.js"],
    // TODO: Uncomment and populate live / github URLs when ready.
    links: {
      // live: "https://uplog.example.com",
      // github: "https://github.com/mohit/uplog",
    },
    status: "TODO: Status (e.g. Live / Shipped)",
    color: "#D97706",
    building: {
      type: "cafe",
      x: 980,
      doorX: 980,
    },
    character: {
      sprite: "/characters/student-3.png",
      placeholderSprite: "/characters/placeholder-3.svg",
      laptopAnchor: { x: 63, y: 58 },
      size: { width: 110, height: 165 },
    },
    screenshots: [
      {
        src: "/projects/uplog-1.svg",
        alt: "Uplog public journey feed preview",
        caption: "TODO: Add caption for Uplog journey feed",
      },
      {
        src: "/projects/uplog-2.svg",
        alt: "Uplog milestone timeline preview",
        caption: "TODO: Add caption for Uplog milestone timeline",
      },
    ],
  },
  {
    id: "omnistore",
    name: "OmniStore",
    oneLiner: "Windows desktop storage manager built for a hackathon",
    description:
      "TODO: Add full OmniStore description covering storage analysis, desktop UX with PySide6, and hackathon goals.",
    role: "TODO: Role (e.g. Desktop Engineer)",
    stack: ["Python", "PySide6", "TODO: Additional libs"],
    // TODO: Uncomment and populate live / github URLs when ready.
    links: {
      // live: "https://omnistore.example.com",
      // github: "https://github.com/mohit/omnistore",
    },
    status: "Hackathon",
    color: "#0F766E",
    building: {
      type: "warehouse",
      x: 1350,
      doorX: 1350,
    },
    character: {
      sprite: "/characters/student-4.png",
      placeholderSprite: "/characters/placeholder-4.svg",
      laptopAnchor: { x: 64, y: 57 },
      size: { width: 110, height: 165 },
    },
    screenshots: [
      {
        src: "/projects/omnistore-1.svg",
        alt: "OmniStore Windows desktop storage overview",
        caption: "TODO: Add caption for OmniStore storage overview",
      },
      {
        src: "/projects/omnistore-2.svg",
        alt: "OmniStore disk cleanup and breakdown view",
        caption: "TODO: Add caption for OmniStore breakdown view",
      },
    ],
  },
];

export default projects;
