export type WordmarkCase = "upper" | "as-typed";

export const WORDMARK_TEXT = "Mohit Fegade";
export const WORDMARK_CASE: WordmarkCase = "as-typed";

export const HOVER_LIFT_EM = 0.045;
export const HOVER_TILT_DEG = 3.5;
export const NEIGHBOR_STRENGTH = 0.35;

export function resolveWordmarkText(
  text: string = WORDMARK_TEXT,
  letterCase: WordmarkCase = WORDMARK_CASE
): string {
  if (letterCase === "upper") {
    return text.toUpperCase();
  }
  return text === "MOHIT FEGADE" ? "Mohit Fegade" : text;
}
