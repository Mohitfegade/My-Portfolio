import type { ReactNode } from "react";
import { TURN } from "@/lib/book/turnMath";
import { c } from "@/lib/story/stageUnits";
import "./book.css";

export type PageTheme =
  | "paper"
  | "cream"
  | "orange"
  | "coral"
  | "pink"
  | "blue"
  | "yellow"
  | "ink";

export interface PaperPageProps {
  side: "left" | "right";
  theme: PageTheme;
  pageNumber?: number;
  totalPages?: number;
  isLastPage?: boolean;
  /** True on Spread 1 left (inside front cover board) and Spread N right (inside back cover board) per E6. */
  coverBoardRim?: boolean;
  children: ReactNode;
  className?: string;
}

const THEME_CLASS: Record<PageTheme, string> = {
  paper: "passport-theme-cream",
  cream: "passport-theme-cream",
  orange: "passport-theme-orange",
  coral: "passport-theme-coral",
  pink: "passport-theme-pink",
  blue: "passport-theme-blue",
  yellow: "passport-theme-yellow",
  ink: "passport-theme-ink",
};

function formatPageNumber(num: number): string {
  return String(Math.max(0, Math.floor(num))).padStart(2, "0");
}

/**
 * Inner static or cloned page surface:
 * - Outer corners rounded 30px (`TURN.CORNER_R`), spine corners 2px (E3).
 * - Inside cover boards (`coverBoardRim`) wrap a crisp ~8px navy leather rim around the
 *   outer left/top/bottom (or right/top/bottom) edges, matching `turn-rest.png` (E6).
 */
export function PaperPage({
  side,
  theme,
  pageNumber,
  totalPages,
  isLastPage = false,
  coverBoardRim = false,
  children,
  className = "",
}: PaperPageProps) {
  const themeClass = THEME_CLASS[theme] ?? THEME_CLASS.cream;
  const spineClass =
    side === "left" ? "passport-spine-left" : "passport-spine-right";

  const radiusStyle =
    side === "left"
      ? {
          borderTopLeftRadius: `${TURN.CORNER_R}px`,
          borderBottomLeftRadius: `${TURN.CORNER_R}px`,
          borderTopRightRadius: "2px",
          borderBottomRightRadius: "2px",
        }
      : {
          borderTopRightRadius: `${TURN.CORNER_R}px`,
          borderBottomRightRadius: `${TURN.CORNER_R}px`,
          borderTopLeftRadius: "2px",
          borderBottomLeftRadius: "2px",
        };

  const formattedPage =
    typeof pageNumber === "number" ? formatPageNumber(pageNumber) : null;
  const formattedTotal =
    typeof totalPages === "number" ? formatPageNumber(totalPages) : null;

  const pageBody = (
    <article
      data-page-side={side}
      data-page-theme={theme}
      style={{
        ...radiusStyle,
        padding: `${c(0.42)} ${c(0.46)} ${c(0.32)}`,
      }}
      className={`passport-paper ${themeClass} relative flex h-full w-full flex-col justify-between overflow-hidden ${className}`.trim()}
    >
      <div
        aria-hidden="true"
        className={`passport-paper-bg ${spineClass}`}
      />

      <div className="relative z-[1] flex min-h-0 flex-1 flex-col">
        {children}
      </div>

      {(isLastPage || formattedPage !== null) && (
        <footer
          className="relative z-[1] flex items-end justify-between gap-2 font-mono leading-snug"
          style={{
            marginTop: c(0.12),
            fontSize: c(0.14),
            letterSpacing: "0.08em",
            color: "var(--page-muted)",
          }}
        >
          {side === "left" && formattedPage !== null ? (
            <span className="tabular-nums opacity-65">
              {formattedPage}
              {formattedTotal ? ` / ${formattedTotal}` : ""}
            </span>
          ) : (
            <span />
          )}

          {isLastPage ? (
            <span className="text-right opacity-75">
              Stamps use an anonymous random ID cookie. No personal data.
            </span>
          ) : side === "right" && formattedPage !== null ? (
            <span className="tabular-nums opacity-65">
              {formattedPage}
              {formattedTotal ? ` / ${formattedTotal}` : ""}
            </span>
          ) : null}
        </footer>
      )}
    </article>
  );

  if (!coverBoardRim) {
    return pageBody;
  }

  return (
    <div
      style={{
        ...radiusStyle,
        paddingTop: "8px",
        paddingBottom: "8px",
        paddingLeft: side === "left" ? "8px" : "0px",
        paddingRight: side === "right" ? "8px" : "0px",
        backgroundColor: "#26366B",
        backgroundImage: "url('/story/textures/leather-navy.webp')",
        backgroundSize: "512px 512px",
        backgroundBlendMode: "multiply",
      }}
      className="h-full w-full"
    >
      {pageBody}
    </div>
  );
}

export default PaperPage;
