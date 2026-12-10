import { SKILLS_COPY } from "@/data/skills";

export interface SkillsHeaderProps {
  pill?: string;
  headline?: string;
  subtitle?: string;
  className?: string;
}

const DEFAULT_SUBTITLE =
  "Drag and fling the tools, click one for a surprise, or hit Auto layout to tidy up.";

export function SkillsHeader({
  pill = SKILLS_COPY.pill,
  headline = SKILLS_COPY.headline,
  subtitle = DEFAULT_SUBTITLE,
  className = "",
}: SkillsHeaderProps) {
  return (
    <header
      className={`mx-auto flex max-w-3xl flex-col items-center text-center ${className}`.trim()}
    >
      <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#14110F] shadow-[0_3px_0_#14110F]">
        <span
          aria-hidden="true"
          className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF6A13]"
        />
        <span>{pill}</span>
      </span>

      <h2
        id="skills-heading"
        className="mt-5 max-w-[42rem] font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.98] tracking-tight text-[#14110F]"
      >
        {headline}
      </h2>

      <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-[#14110F]/80 sm:text-lg">
        {subtitle}
      </p>
    </header>
  );
}

export default SkillsHeader;
