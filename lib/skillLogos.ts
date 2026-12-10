import rawGeneratedLogos from "@/data/skillLogos.generated.json";
import { SKILL_LOGO_MAP, type SkillLucideFallback } from "@/data/skillLogoMap";
import { LOGO_STYLE, type LogoStyle } from "@/lib/skillLogoConfig";
import type { GeneratedSkillLogo, SkillTileTone } from "@/types/skills";

export interface ResolvedSkillLogo {
  src: string | null;
  variants: string[];
  brandHex: string | null;
  license: string | null;
  source: string | null;
  fallbackIcon: SkillLucideFallback | null;
}

function isGeneratedSkillLogo(value: unknown): value is GeneratedSkillLogo {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    Array.isArray(record.variants)
  );
}

/**
 * Returns the parsed generated skill logo metadata from `data/skillLogos.generated.json`,
 * safely tolerating an empty array or missing fields.
 */
export function getGeneratedSkillLogos(): GeneratedSkillLogo[] {
  if (!Array.isArray(rawGeneratedLogos)) {
    return [];
  }
  return (rawGeneratedLogos as unknown[]).filter(isGeneratedSkillLogo);
}

const generatedById = new Map<string, GeneratedSkillLogo>(
  getGeneratedSkillLogos().map((entry) => [entry.id, entry])
);

function pickVariant(
  variants: string[],
  style: LogoStyle,
  tileTone?: SkillTileTone
): string | null {
  if (variants.length === 0) {
    return null;
  }

  if (style === "mono") {
    if (variants.includes("mono")) {
      return "mono";
    }
    if (variants.includes("default")) {
      return "default";
    }
    return variants[0] ?? null;
  }

  // `"brand"` defaults to `"default"` across cream and ink tiles (tileTone kept for future per-tone tuning).
  void tileTone;
  if (variants.includes("default")) {
    return "default";
  }
  return variants[0] ?? null;
}

/**
 * Resolves the SVG asset path, metadata, and optional Lucide fallback icon for a skill ID.
 */
export function resolveSkillLogo(
  skillId: string,
  styleOverride?: LogoStyle,
  tileTone?: "cream" | "ink"
): ResolvedSkillLogo {
  const style = styleOverride ?? LOGO_STYLE;
  const fallbackIcon = SKILL_LOGO_MAP[skillId]?.lucideFallback ?? null;
  const generated = generatedById.get(skillId);

  if (!generated) {
    return {
      src: null,
      variants: [],
      brandHex: null,
      license: null,
      source: null,
      fallbackIcon,
    };
  }

  const variants = generated.variants.filter(
    (variant): variant is string => typeof variant === "string" && variant.length > 0
  );
  const chosenVariant = pickVariant(variants, style, tileTone);
  const src = chosenVariant ? `/skills/${skillId}/${chosenVariant}.svg` : null;

  return {
    src,
    variants,
    brandHex: typeof generated.brandHex === "string" && generated.brandHex.length > 0 ? generated.brandHex : null,
    license: typeof generated.license === "string" && generated.license.length > 0 ? generated.license : null,
    source: typeof generated.source === "string" && generated.source.length > 0 ? generated.source : null,
    fallbackIcon,
  };
}

export default resolveSkillLogo;
