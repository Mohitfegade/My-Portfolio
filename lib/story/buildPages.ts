import type { Spread } from "@/lib/story/types";

export type BookPageKind = "cover" | "spread-left" | "spread-right" | "back";

export interface BookPageDescriptor {
  key: string;
  pageIndex: number;
  spreadIndex: number;
  kind: BookPageKind;
  density: "hard" | "soft";
  coverBoardRim?: boolean;
  spread?: Spread;
}

export interface BookLeafDescriptor {
  leafIndex: number; // 0 = cover/s1.left, N = sN.right/backCover
  density: "hard" | "soft";
  front: BookPageDescriptor;
  back: BookPageDescriptor;
  underLeft: BookPageDescriptor | null;
  underRight: BookPageDescriptor | null;
}

/**
 * Converts ordered spreads into the canonical even-length page array:
 * [cover, spread1 left, spread1 right, ..., spreadN left, spreadN right, back cover].
 */
export function buildPages(spreads: readonly Spread[]): BookPageDescriptor[] {
  if (spreads.length === 0) return [];

  const pages: BookPageDescriptor[] = [
    {
      key: "page-cover",
      pageIndex: 0,
      spreadIndex: 0,
      kind: "cover",
      density: "hard",
    },
  ];

  spreads.forEach((spread, idx) => {
    const spreadIndex = idx + 1;
    const isFirstSpread = idx === 0;
    const isLastSpread = idx === spreads.length - 1;
    pages.push({
      key: `page-${spread.id}-left`,
      pageIndex: pages.length,
      spreadIndex,
      kind: "spread-left",
      density: isFirstSpread ? "hard" : "soft",
      coverBoardRim: isFirstSpread,
      spread,
    });
    pages.push({
      key: `page-${spread.id}-right`,
      pageIndex: pages.length,
      spreadIndex,
      kind: "spread-right",
      density: isLastSpread ? "hard" : "soft",
      coverBoardRim: isLastSpread,
      spread,
    });
  });

  pages.push({
    key: "page-back-cover",
    pageIndex: pages.length,
    spreadIndex: spreads.length + 1,
    kind: "back",
    density: "hard",
  });

  return pages;
}

/**
 * Resolves Leaf `k` (`0 .. spreads.length`) sitting between state `k` and state `k + 1`.
 */
export function getLeafDescriptor(
  spreads: readonly Spread[],
  leafIndex: number,
): BookLeafDescriptor | null {
  const N = spreads.length;
  if (N === 0 || leafIndex < 0 || leafIndex > N) return null;

  const pages = buildPages(spreads);
  // State k has left = pages[2k-1] (or null if k=0), right = pages[2k]
  // State k+1 has left = pages[2k+1], right = pages[2k+2] (or null if k=N)
  const front = pages[leafIndex * 2];
  const back = pages[leafIndex * 2 + 1];
  const underLeft = leafIndex === 0 ? null : pages[leafIndex * 2 - 1];
  const underRight = leafIndex === N ? null : pages[leafIndex * 2 + 2];

  const isHard = leafIndex === 0 || leafIndex === N;
  return {
    leafIndex,
    density: isHard ? "hard" : "soft",
    front,
    back,
    underLeft,
    underRight,
  };
}
