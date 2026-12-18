import type React from "react";

export type StatCell = {
  id: string;
  label: string;
  value: number | null;
  text: string;
  format: "int" | "percent" | "compact" | "text";
};

export type RingTick = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  opacity: number;
  date?: string;
  formattedDate?: string;
  count?: number;
  category?: string;
  categorySlug?: string;
  delayMs?: number;
  strokeWidth?: number;
};

export type RingTrack = {
  key: string;
  radius: number;
  bandThickness: number;
  label?: string;
  labelX?: number;
  labelY?: number;
};

export type RingMonthMark = {
  key: string;
  label: string;
  x: number;
  y: number;
};

export type RingSegment = {
  id: string;
  label: string;
  color: string;
  value: number;
  percentText?: string;
  subLabel?: string;
  categorySlug?: string;
};

export type RingModel = {
  ticks: RingTick[];
  centerValue: number;
  centerLabel: string;
  size: number;
  centerSublabel?: string;
  tracks?: RingTrack[];
  segments?: RingSegment[];
  months?: RingMonthMark[];
  nowMarker?: { x: number; y: number; labelX: number; labelY: number } | null;
  notch?: { x: number; y1: number; y2: number } | null;
  monthlyTotals?: { key: string; label: string; total: number }[];
  unitLabel?: string;
  ariaLabel?: string;
};

export type PanelModel = {
  id: string;
  label: string;
  accent: string;
  iconKey: "github" | "leetcode" | "youtube";
  status: "live" | "snapshot" | "empty";
  header: {
    identity: string;
    since: string;
    caption: string;
    range: string;
    profileUrl: string;
  };
  avatar: { src: string | null; alt: string };
  leftExtra?: React.ReactNode;
  ring: RingModel;
  rightHeading?: string;
  rows: { id: string; node: React.ReactNode }[];
  rightExtra?: React.ReactNode;
  stats: StatCell[];
  footnote: string;
  hoverCss?: string;
};
