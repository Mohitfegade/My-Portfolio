export type ChapterKind =
  | "origin"
  | "learning"
  | "communities"
  | "building"
  | "now";

export type StickerName =
  | "trophy"
  | "mic"
  | "badge"
  | "camera"
  | "rocket"
  | "pin"
  | "star"
  | "laptop"
  | "flag";

export interface ChapterPhoto {
  src: string;
  alt: string;
  caption?: string;
  ratio?: "portrait" | "landscape" | "square";
  rotate?: number;
}

export interface Chapter {
  id: string;
  number: string;
  kind: ChapterKind;
  eyebrow: string;
  title: string;
  accentWord?: string;
  story: string;
  chips: readonly string[];
  photos: readonly ChapterPhoto[];
  stickers: readonly StickerName[];
}
