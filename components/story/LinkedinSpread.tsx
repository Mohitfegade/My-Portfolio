import {
  LinkedinLeftBlueprint,
  LinkedinRightList,
} from "@/components/story/LinkedinClient";
import type { StoryData } from "@/data/story";
import type { Spread } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

function extractLinkedinSlug(url: string): string {
  const match = /linkedin\.com\/in\/([^/?#]+)/i.exec(url);
  return match?.[1] || "mohitfegade777";
}

/**
 * Chapter 04 LinkedIn spread matching the uploaded cream editorial blueprint:
 * - Left page cream: `03 / LINKEDIN`, two large serif metric highlights from real data,
 *   editorial bio note, and rounded author card with portrait & focus chips.
 * - Right page cream: `FEATURED POSTS` + `• LINKEDIN` pill, 2 spacious interactive post cards
 *   (with page switcher for all 4 real dispatches), and `Connect on LinkedIn` bottom card.
 */
export function buildLinkedinSpread(data: StoryData): Spread | null {
  const { linkedin } = data.chapters;
  if (!linkedin.profileUrl || isTodo(linkedin.profileUrl)) {
    return null;
  }

  const usable = linkedin.items
    .filter(
      (item) =>
        Boolean(item.id && item.title && item.url) &&
        !isTodo(item.title) &&
        !isTodo(item.url),
    )
    .slice(0, 5);

  if (usable.length === 0) {
    return null;
  }

  const handleSlug = extractLinkedinSlug(linkedin.profileUrl);

  return {
    id: "linkedin",
    hash: "#story-linkedin",
    tabLabel: "LinkedIn",
    tabColor: "#275CB5",
    left: {
      id: "linkedin-left",
      theme: "paper",
      node: (
        <LinkedinLeftBlueprint
          fullName={data.about.fullName}
          handleSlug={handleSlug}
          portraitSrc={data.about.portraitSrc}
          portraitFallbackSrc={data.about.portraitFallbackSrc}
          note={linkedin.note}
          roles={data.about.roles}
          items={usable}
        />
      ),
    },
    right: {
      id: "linkedin-right",
      theme: "paper",
      node: (
        <LinkedinRightList
          items={usable}
          profileUrl={linkedin.profileUrl}
          handleSlug={handleSlug}
        />
      ),
    },
  };
}

export default buildLinkedinSpread;
