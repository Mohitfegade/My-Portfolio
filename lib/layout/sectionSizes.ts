/**
 * Estimated minimum heights for each top-level home page section across
 * 360px–2560px viewports so deferred placeholders match rendered heights
 * closely and prevent Cumulative Layout Shift (CLS).
 *
 * Measured against the rendered home page via Playwright at:
 *   360x740, 390x844, 768x1024, 1280x720, 1440x900, 1920x1080, 2560x1440
 *
 * - hero:     740 | 844 | 1024 | 720  | 900  | 1080 | 1440 (100svh)
 * - story:    740 | 844 | 1024 | 720  | 900  | 1080 | 1440 (max(100vh, 640px))
 * - skills:   835 | 893 | 775  | 773  | 874  | 876  | 876
 * - projects: 305 | 317 | 661  | 807  | 869  | 1019 | 1219
 * - journey:  3941| 3812| 5099 | 3597 | 4486 | 5375 | 7154 (~500svh)
 * - activity: 1422| 1436| 988  | 787  | 787  | 787  | 787  (stacked < lg)
 * - footer:   responsive footer block (estimated ~520px desktop, ~780px mobile)
 */

export const SECTION_MIN_HEIGHTS = {
  hero: "clamp(640px, 100svh, 1440px)",
  story: "clamp(640px, 100svh, 1440px)",
  skills: "clamp(770px, 60vw, 880px)",
  projects: "clamp(305px, calc(160px + 41.5vw), 1220px)",
  journey: "clamp(3600px, 500svh, 7200px)",
  activity: "clamp(780px, calc(1600px - 56vw), 1440px)",
  footer: "clamp(520px, calc(960px - 30vw), 820px)",
} as const;

export type SectionSizeKey = keyof typeof SECTION_MIN_HEIGHTS;
