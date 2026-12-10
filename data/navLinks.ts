import { journeyChapters } from "./journey";
import { shouldRenderJourneySection } from "@/lib/journeyConfig";

export interface NavLinkItem {
  label: string;
  id: string;
  enabled: boolean;
}

export interface ResolvedNavLink {
  label: string;
  id: string;
  href: string;
}

const journeyAvailable = shouldRenderJourneySection(journeyChapters);

export const navLinksConfig: readonly NavLinkItem[] = [
  { label: "About", id: "about", enabled: true },
  { label: "Skills", id: "skills", enabled: true },
  { label: "Projects", id: "projects", enabled: true },
  { label: "Journey", id: "journey", enabled: journeyAvailable },
  { label: "GitHub", id: "github", enabled: true },
  { label: "Coding", id: "coding", enabled: false },
  { label: "Social", id: "social", enabled: false },
  { label: "Contact", id: "footer", enabled: true },
] as const;

export function getEnabledNavLinks(
  items: readonly NavLinkItem[] = navLinksConfig,
): ResolvedNavLink[] {
  return items
    .filter((item) => item.enabled)
    .map((item) => ({
      label: item.label,
      id: item.id,
      href: `#${item.id}`,
    }));
}

export const enabledNavLinks: readonly ResolvedNavLink[] = getEnabledNavLinks();

export default navLinksConfig;
