import type { SpreadId } from "@/lib/story/types";

export const VISITED_CHAPTERS_STORAGE_KEY = "legacy_passport_visited_v1";
export const VISITOR_STAMPS_STORAGE_KEY = "legacy_passport_stamps_v1";
export const PASSPORT_UPDATED_EVENT = "legacy-passport-updated";

function readUniqueStringList(key: string): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

function writeStringList(key: string, values: readonly string[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Ignore storage quota, private browsing, or blocked localStorage errors.
  }

  try {
    window.dispatchEvent(new CustomEvent(PASSPORT_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch errors in restricted environments.
  }
}

/** Returns unique chapter spread IDs previously visited by the visitor. */
export function getVisitedChapters(): SpreadId[] {
  return readUniqueStringList(VISITED_CHAPTERS_STORAGE_KEY) as SpreadId[];
}

/** Records a visited chapter spread ID in localStorage and notifies listeners. */
export function recordVisitedChapter(id: SpreadId): SpreadId[] {
  const current = getVisitedChapters();
  if (typeof window === "undefined" || !id || current.includes(id)) {
    return current;
  }

  const next: SpreadId[] = [...current, id];
  writeStringList(VISITED_CHAPTERS_STORAGE_KEY, next);
  return next;
}

/** Returns unique item IDs stamped by the visitor in localStorage. */
export function getVisitorStamps(): string[] {
  return readUniqueStringList(VISITOR_STAMPS_STORAGE_KEY);
}

/** Adds or removes a visitor stamp ID in localStorage and notifies listeners. */
export function recordVisitorStamp(itemId: string, stamped: boolean): string[] {
  const current = getVisitorStamps();
  if (typeof window === "undefined" || !itemId) {
    return current;
  }

  const exists = current.includes(itemId);
  if (stamped && exists) {
    return current;
  }
  if (!stamped && !exists) {
    return current;
  }

  const next = stamped
    ? [...current, itemId]
    : current.filter((existing) => existing !== itemId);

  writeStringList(VISITOR_STAMPS_STORAGE_KEY, next);
  return next;
}
