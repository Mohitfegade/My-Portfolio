import { c } from "@/lib/story/stageUnits";

export interface DotTextProps {
  text?: string;
  tone?: "dark" | "light";
  className?: string;
}

/**
 * Vertical DotGothic16 margin stamp ("FEGADE · 2026") on the right page outer edge.
 */
export function DotText({
  text = "FEGADE · 2026",
  tone = "dark",
  className = "",
}: DotTextProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-[19] hidden select-none font-dot uppercase md:block ${className}`.trim()}
      style={{
        right: c(0.18),
        top: c(1.05),
        fontSize: c(0.16),
        letterSpacing: "0.22em",
        writingMode: "vertical-rl",
        color:
          tone === "light"
            ? "rgba(255, 253, 248, 0.54)"
            : "rgba(20, 17, 15, 0.34)",
      }}
    >
      {text}
    </div>
  );
}

export default DotText;
