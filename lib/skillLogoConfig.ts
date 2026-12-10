export type LogoStyle = "brand" | "mono";

/**
 * Controls which SVG variant is preferred when resolving skill logos:
 * - `"mono"`: uses theSVG library's own `"mono"` variant (falling back to `"default"` if unavailable).
 * - `"brand"`: uses `"default"` (or `"dark"` if needed on ink surfaces).
 */
export const LOGO_STYLE: LogoStyle = "brand";

export default LOGO_STYLE;
