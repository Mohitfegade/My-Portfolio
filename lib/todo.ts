/**
 * Checks whether a value is a placeholder TODO string.
 * Any string matching "TODO" (case-insensitive, optionally followed by ":")
 * is treated as unfinished content.
 */
export function isTodo(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^TODO(?:\b|:|$)/i.test(trimmed);
}

/** True outside production builds so unfinished TODO tiles can show a dev placeholder. */
export function isDevMode(): boolean {
  return process.env.NODE_ENV !== "production";
}

/**
 * In production, fields whose value is "TODO" render nothing.
 * In development, they render a subtle dashed outline labelled TODO.
 */
export function shouldRenderTodoValue(value: unknown): boolean {
  return !isTodo(value) || isDevMode();
}

export const TODO_DEV_OUTLINE_CLASS =
  "border border-dashed border-[#BDB3A5] bg-[#FAF7F2]/70 text-[#14110F]/65";
