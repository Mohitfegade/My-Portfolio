import { isTodo } from "@/lib/todo";

export interface RoadmapItem {
  id: string;
  title: string;
  dateLabel: string;
  kind: "plan" | "vlog" | "book";
  videoId?: string;
}

export type RoadmapStatus = "shipped" | "coming_up";

/** Returns true when a roadmap item has a concrete, non-TODO YouTube videoId. */
export function isRoadmapItemShipped(item: RoadmapItem): boolean {
  return Boolean(
    item.videoId && item.videoId.trim().length > 0 && !isTodo(item.videoId),
  );
}

/** Derives display status from whether a concrete videoId has been attached. */
export function getRoadmapItemStatus(item: RoadmapItem): RoadmapStatus {
  return isRoadmapItemShipped(item) ? "shipped" : "coming_up";
}

export const roadmapItems: readonly RoadmapItem[] = [
  {
    id: "roadmap-2027-plan",
    title: "My 2027 Plan: Internship + Self Growth (College Student)",
    dateLabel: "30/31 Dec 2026",
    kind: "plan",
  },
  {
    id: "roadmap-first-15-days",
    title: "How's the new year going? First 15 days of 2027",
    dateLabel: "15 Jan 2027",
    kind: "vlog",
  },
  {
    id: "roadmap-atomic-habits",
    title: "Atomic Habits — Book Video",
    dateLabel: "30/31 Jan 2027",
    kind: "book",
  },
];

/** Stable list of roadmap item IDs for cross-checking and navigation. */
export function getRoadmapIds(): string[] {
  return roadmapItems.map((item) => item.id);
}
