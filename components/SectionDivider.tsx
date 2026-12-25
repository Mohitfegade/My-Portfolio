const TOWN_PALETTE = {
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

export type SectionDividerVariant =
  | "hero-to-about"
  | "about-to-skills"
  | "skills-to-projects";

export interface SectionDividerProps {
  variant?: SectionDividerVariant;
  className?: string;
}

export function SectionDivider({
  variant = "hero-to-about",
  className = "",
}: SectionDividerProps) {
  if (variant === "about-to-skills") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none relative mx-auto h-9 w-full max-w-[1440px] select-none overflow-hidden bg-[var(--bg)] sm:h-10 ${className}`.trim()}
      >
        <svg
          viewBox="0 0 1200 40"
          preserveAspectRatio="none"
          focusable="false"
          className="block h-full w-full"
        >
          <rect x="0" y="18.5" width="1200" height="3" fill="#E9E3DA" />
          <line
            x1="0"
            y1="20"
            x2="1200"
            y2="20"
            stroke="#D8D0C4"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <svg
          viewBox="0 0 96 20"
          preserveAspectRatio="xMidYMid meet"
          focusable="false"
          className="pointer-events-none absolute left-1/2 top-1/2 h-5 w-24 -translate-x-1/2 -translate-y-1/2"
        >
          <rect
            x="24"
            y="4"
            width="48"
            height="12"
            rx="6"
            fill="#FAF7F2"
            stroke="#D8D0C4"
            strokeWidth="1.25"
          />
          <line
            x1="31"
            y1="10"
            x2="39"
            y2="10"
            stroke="#BDB3A5"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="48" cy="10" r="3" fill="#FF6A13" />
          <line
            x1="57"
            y1="10"
            x2="65"
            y2="10"
            stroke="#BDB3A5"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (variant === "skills-to-projects") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none relative h-[var(--divider-h,48px)] max-h-12 w-full select-none overflow-hidden bg-[var(--bg)] ${className}`.trim()}
      >
        <svg
          viewBox="0 0 1440 48"
          preserveAspectRatio="xMidYMax slice"
          focusable="false"
          className="block h-full w-full"
        >
          {/* Distant muted roofline silhouettes */}
          <path
            d="M0 47.5 H110 V32 L132 19 L154 32 V47.5 H260 V28 H312 V47.5 H445 V30 L472 16 L499 30 V47.5 H640 V34 H704 V47.5 H840 V27 L868 13 L896 27 V47.5 H1035 V31 H1098 V47.5 H1230 V29 L1258 17 L1286 29 V47.5 H1440"
            fill="#E9E3DA"
          />
          {/* Foreground sharper flat roofs, gables & chimneys */}
          <path
            d="M48 47.5 V35 H92 V47.5 M176 47.5 V30 L198 20 L220 30 V47.5 M344 47.5 V26 H360 V18 H368 V26 H392 V47.5 M540 47.5 V29 L566 17 L592 29 V47.5 M736 47.5 V28 H798 V47.5 M930 47.5 V31 L958 19 L986 31 V47.5 M1136 47.5 V27 H1196 V47.5 M1324 47.5 V33 H1382 V47.5"
            fill="#D8D0C4"
          />
          <line
            x1="0"
            y1="47.375"
            x2="1440"
            y2="47.375"
            stroke="#BDB3A5"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative h-10 w-full select-none overflow-hidden bg-[var(--bg)] sm:h-12 ${className}`.trim()}
    >
      <svg
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
        focusable="false"
        className="block h-full w-full"
      >
        <path
          d="M 0 18 C 240 10, 480 26, 720 19 C 960 12, 1200 25, 1440 17 L 1440 24 C 1200 31, 960 20, 720 26 C 480 33, 240 18, 0 25 Z"
          fill={TOWN_PALETTE.grayLight}
        />
        <path
          d="M 0 24 C 240 16, 480 31, 720 24 C 960 17, 1200 29, 1440 22"
          fill="none"
          stroke={TOWN_PALETTE.grayMid}
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <svg
        viewBox="0 0 80 16"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
        className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-20 -translate-x-1/2 -translate-y-1/2"
      >
        <rect
          x="26"
          y="4"
          width="28"
          height="8"
          rx="4"
          fill={TOWN_PALETTE.bg}
        />
        <line
          x1="29"
          y1="8"
          x2="34"
          y2="8"
          stroke={TOWN_PALETTE.grayMid}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="40" cy="8" r="2.75" fill="#FF6A13" />
        <line
          x1="46"
          y1="8"
          x2="51"
          y2="8"
          stroke={TOWN_PALETTE.grayMid}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default SectionDivider;
