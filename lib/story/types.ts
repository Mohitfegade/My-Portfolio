import type React from "react";

export type SpreadId =
  | "about"
  | "youtube"
  | "instagram"
  | "linkedin"
  | "consumption"
  | "roadmap"
  | "hello"
  | "thankyou";

export type PageTheme =
  | "paper"
  | "orange"
  | "ink"
  | "coral"
  | "pink"
  | "blue"
  | "yellow";

export type PageSide = {
  id: string;
  theme: PageTheme;
  node: React.ReactNode;
};

export type Spread = {
  id: SpreadId;
  hash: string;
  tabLabel: string;
  tabColor: string;
  left: PageSide;
  right: PageSide;
  sideNode?: React.ReactNode;
};

export type StoryItem = {
  id: string;
  platform: "youtube" | "instagram" | "linkedin";
  kind: "video" | "short" | "reel" | "post" | "story";
  title: string;
  excerpt?: string;
  coverSrc: string | null;
  url: string;
  videoId?: string;
  dateISO?: string;
  pinned?: boolean;
  topic?: string;
  durationLabel?: string;
  views?: number;
};

export type StampInfo = {
  count: number;
  mine: boolean;
};

export type StampsApi = {
  enabled: boolean;
  stamps: Record<string, StampInfo>;
};

export type StoryHighlightFrame = {
  id: string;
  type: "image" | "video";
  src: string;
  caption?: string;
  durationMs?: number;
};

export type StoryHighlight = {
  id: string;
  title: string;
  coverSrc: string;
  frames: StoryHighlightFrame[];
};

export type StoryChapterMeta = Pick<
  Spread,
  "id" | "hash" | "tabLabel" | "tabColor"
>;
