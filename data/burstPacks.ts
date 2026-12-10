import { BURST_WORDS } from "@/data/burstWords";

export type GlyphName =
  | "star4"
  | "star8"
  | "asterisk"
  | "sparkLines"
  | "circle"
  | "ring"
  | "dotTrio"
  | "triangle"
  | "square"
  | "diamond"
  | "plus"
  | "heart"
  | "play"
  | "note"
  | "notes"
  | "bubble"
  | "braces"
  | "brackets"
  | "angle"
  | "terminal"
  | "branch"
  | "commit"
  | "merge"
  | "check"
  | "bolt"
  | "orbit"
  | "hexagon"
  | "leaf"
  | "rocket"
  | "wave"
  | "camera"
  | "thumb"
  | "bell"
  | "film"
  | "playhead"
  | "cube"
  | "arrows"
  | "globe"
  | "link"
  | "inBadge"
  | "arrowRight"
  | "question";

export interface BurstPack {
  pills: string[];
  glyphs: GlyphName[];
  palette?: string[];
  arrowShare?: number;
}

export const BURST_PACKS: Record<string, BurstPack> = {
  // Skills (reuse existing pill lists from data/burstWords.ts)
  html: {
    pills: BURST_WORDS.html,
    glyphs: ["angle", "brackets", "square"],
  },
  css: {
    pills: BURST_WORDS.css,
    glyphs: ["braces", "circle", "wave"],
  },
  javascript: {
    pills: BURST_WORDS.javascript,
    glyphs: ["braces", "bolt", "circle"],
  },
  react: {
    pills: BURST_WORDS.react,
    glyphs: ["orbit", "circle", "star4"],
  },
  nextjs: {
    pills: BURST_WORDS.nextjs,
    glyphs: ["triangle", "circle", "bolt"],
  },
  "tailwind-css": {
    pills: BURST_WORDS["tailwind-css"],
    glyphs: ["wave", "circle", "square"],
  },
  nodejs: {
    pills: BURST_WORDS.nodejs,
    glyphs: ["hexagon", "circle", "bolt"],
  },
  express: {
    pills: BURST_WORDS.express,
    glyphs: ["arrowRight", "brackets", "bolt"],
  },
  "rest-apis": {
    pills: BURST_WORDS["rest-apis"],
    glyphs: ["arrows", "globe", "check"],
  },
  postman: {
    pills: BURST_WORDS.postman,
    glyphs: ["rocket", "bolt", "check"],
  },
  mongodb: {
    pills: BURST_WORDS.mongodb,
    glyphs: ["leaf", "circle", "hexagon"],
  },
  python: {
    pills: BURST_WORDS.python,
    glyphs: ["circle", "brackets", "star4"],
  },
  pyside6: {
    pills: BURST_WORDS.pyside6,
    glyphs: ["square", "circle", "bolt"],
  },
  vercel: {
    pills: BURST_WORDS.vercel,
    glyphs: ["triangle", "circle", "check"],
  },
  render: {
    pills: BURST_WORDS.render,
    glyphs: ["cube", "circle", "check"],
  },

  // Apps
  claude: {
    pills: [
      "Thinking…",
      "Drafting…",
      "Brainstorming…",
      "Pondering…",
      "Done ✓",
      "Refactoring…",
      "Summarizing…",
      "Ask me",
      "Reviewing…",
    ],
    glyphs: ["asterisk", "star8", "sparkLines", "circle", "ring"],
  },
  chatgpt: {
    pills: [
      "Thinking…",
      "New chat",
      "Prompt →",
      "Debugging…",
      "Rewrite",
      "Summarize",
      "Brainstorm",
      "Done ✓",
      "Ask anything",
    ],
    glyphs: ["bubble", "hexagon", "star4", "sparkLines", "circle"],
  },
  vscode: {
    pills: [
      "git commit",
      "npm run dev",
      "Ctrl+P",
      "extensions",
      "snippet",
      "Debugging…",
      "Problems: 0",
      "Saved ✓",
      "Format on save",
      "Terminal",
    ],
    glyphs: ["braces", "brackets", "angle", "terminal", "bolt", "check"],
  },
  github: {
    pills: [
      "commit",
      "push ↑",
      "Merged ✓",
      "fork",
      "branch",
      "issues",
      "review",
      "stars",
      "Actions ✓",
      "Pull request",
    ],
    glyphs: ["branch", "commit", "merge", "star4", "check", "circle"],
    arrowShare: 0.3,
  },
  linkedin: {
    pills: [
      "Connect +",
      "New message",
      "Let's connect",
      "Endorsed ✓",
      "Profile views",
      "Post",
      "Jobs",
      "Network",
      "Congrats!",
    ],
    glyphs: ["inBadge", "link", "plus", "bell", "circle"],
    arrowShare: 0.3,
  },
  youtube: {
    pills: [
      "Subscribe",
      "Upload ↑",
      "Watch later",
      "Views",
      "Thumbnail",
      "Comments",
      "Like",
      "Shorts",
      "Studio",
      "Playlist",
    ],
    glyphs: ["play", "bell", "thumb", "circle", "film"],
  },
  instagram: {
    pills: [
      "Reels",
      "Stories",
      "Followers",
      "DM",
      "Explore",
      "New post",
      "Likes",
      "Carousel",
      "#hashtag",
    ],
    glyphs: ["heart", "camera", "star4", "circle", "sparkLines"],
    palette: ["#E1306C", "#833AB4", "#F77737"],
  },
  davinci: {
    pills: [
      "Timeline",
      "Color grade",
      "Cut",
      "Render queue",
      "Export",
      "Keyframes",
      "Fusion",
      "LUT",
      "Audio mix",
      "Rendering…",
    ],
    glyphs: ["film", "playhead", "circle", "square", "triangle", "wave"],
  },
  spotify: {
    pills: [
      "now playing",
      "on repeat",
      "focus mix",
      "Shuffle",
      "Liked Songs",
      "Queue",
      "Playlist",
      "New episode",
      "Daily Mix",
      "Up next",
    ],
    glyphs: ["note", "notes", "play", "circle", "wave", "star4"],
  },
};

export function getBurstPack(id: string, fallbackName?: string): BurstPack {
  const pack = BURST_PACKS[id];
  if (!pack) {
    return {
      pills: [fallbackName ?? id],
      glyphs: ["star4", "circle"],
    };
  }

  return {
    pills: [...pack.pills],
    glyphs: [...pack.glyphs],
    ...(pack.palette ? { palette: [...pack.palette] } : {}),
    ...(pack.arrowShare !== undefined ? { arrowShare: pack.arrowShare } : {}),
  };
}

export function getBurstWords(id: string, fallbackName?: string): string[] {
  return getBurstPack(id, fallbackName).pills;
}

export default BURST_PACKS;
