import { socials } from "@/data/site";
import defaultSkills, { SKILLS_COPY } from "@/data/skills";
import { isTodo, shouldRenderTodoValue } from "@/lib/todo";
import type { SkillItem, SkillTab } from "@/types/skills";

export interface SkillsListProps {
  items?: readonly SkillItem[];
  reducedMotionStatic?: boolean;
  className?: string;
}

const TAB_LABELS: Record<SkillTab, string> = Object.fromEntries(
  SKILLS_COPY.tabs.map((tab) => [tab.id, tab.label])
) as Record<SkillTab, string>;

function getTabLabel(tab: SkillTab): string {
  return TAB_LABELS[tab] ?? tab;
}

export function SkillsList({
  items = defaultSkills,
  reducedMotionStatic = false,
  className = "",
}: SkillsListProps) {
  const safeItems = items.filter((item) => shouldRenderTodoValue(item.name));
  const skillsCount = safeItems.filter((item) => item.tab === "skills").length;
  const appsCount = safeItems.filter((item) => item.tab === "apps").length;

  return (
    <>
      <ul
        aria-label="Skills and apps list"
        className={`sr-only ${!reducedMotionStatic ? className : ""}`.trim()}
      >
        {safeItems.map((item) => {
          const linkUrl = item.link ? socials[item.link] : undefined;
          const hasValidLink =
            Boolean(item.link) &&
            Boolean(item.linkLabel) &&
            !isTodo(item.linkLabel) &&
            Boolean(linkUrl) &&
            !isTodo(linkUrl);

          return (
            <li key={item.id}>
              <span>
                {item.name} — {item.category} ({getTabLabel(item.tab)})
              </span>
              {hasValidLink && linkUrl && item.linkLabel ? (
                <>
                  {" "}
                  <a
                    href={linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
                  >
                    {item.linkLabel}
                  </a>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>

      {reducedMotionStatic ? (
        <p
          role="note"
          className={`mt-4 inline-flex flex-wrap items-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-4 py-1.5 font-mono text-xs text-[#14110F] shadow-[0_3px_0_#14110F] ${className}`.trim()}
        >
          Reduced motion active — static grid layout; floating, bursts, and
          vacuum disabled ({skillsCount} {getTabLabel("skills")}, {appsCount}{" "}
          {getTabLabel("apps")}).
        </p>
      ) : null}
    </>
  );
}

export default SkillsList;
