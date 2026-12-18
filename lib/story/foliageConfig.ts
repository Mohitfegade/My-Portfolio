/**
 * Baked foliage shadow configuration for the desk stage.
 * Both layers share identical leaf geometry (`rgb(8, 45, 22)`) and differ only
 * in blur softness and layer opacity so the desk and book share one sun angle.
 *
 * Contrast check under OVER_OPACITY (0.07) with normal alpha compositing:
 * - Cream #F3EDE2 + ink #14110F: ~14.08:1 (>= 4.5:1)
 * - Coral #ED5C4E + ink #14110F: ~4.97:1 (>= 4.5:1)
 * - Blue #275CB5 + paper #FFFDF8: ~5.84:1 (>= 4.5:1)
 */
export const foliageConfig = {
  UNDER_OPACITY: 0.38,
  OVER_OPACITY: 0.07,
  COVERAGE_TARGET: 0.25,
} as const;
