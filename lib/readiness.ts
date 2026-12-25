/**
 * Lightweight, SSR-safe readiness registry for cross-section coordination.
 *
 * Sections and deferred subtrees call `markReady(name)` once they are hydrated
 * and painted. Coordinators await `whenReady(names, timeoutMs)` which always
 * resolves on timeout so preloader/reveal flows can never hang.
 *
 * In development, `window.__ready` mirrors the internal readiness map.
 */

type Listener = () => void;

const readyMap = new Map<string, boolean>();
const listeners = new Map<string, Set<Listener>>();

function isDev(): boolean {
  return (
    typeof process !== "undefined" &&
    process.env !== undefined &&
    process.env.NODE_ENV !== "production"
  );
}

function syncDevWindow(): void {
  if (typeof window === "undefined" || !isDev()) return;
  const record: Record<string, boolean> = {};
  readyMap.forEach((value, key) => {
    record[key] = value;
  });
  window.__ready = record;
}

declare global {
  interface Window {
    __ready?: Record<string, boolean>;
  }
}

export function isReady(name: string): boolean {
  return readyMap.get(name) === true;
}

export function markReady(name: string): void {
  if (!name || readyMap.get(name) === true) return;
  readyMap.set(name, true);
  syncDevWindow();

  const waiters = listeners.get(name);
  if (waiters) {
    listeners.delete(name);
    waiters.forEach((fn) => fn());
  }
}

export function whenReady(
  names: string[],
  timeoutMs: number = 4000,
): Promise<void> {
  const uniqueNames = Array.from(new Set(names.filter(Boolean)));
  const pending = new Set<string>();

  for (const name of uniqueNames) {
    if (!isReady(name)) {
      pending.add(name);
    }
  }

  if (pending.size === 0) {
    return Promise.resolve();
  }

  const safeTimeout =
    typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs >= 0
      ? timeoutMs
      : 4000;

  return new Promise<void>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const cleanups: Array<() => void> = [];

    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      while (cleanups.length > 0) {
        const fn = cleanups.pop();
        fn?.();
      }
      resolve();
    };

    for (const name of pending) {
      const onFlag = () => {
        pending.delete(name);
        if (pending.size === 0) {
          finish();
        }
      };

      let set = listeners.get(name);
      if (!set) {
        set = new Set<Listener>();
        listeners.set(name, set);
      }
      set.add(onFlag);

      cleanups.push(() => {
        const current = listeners.get(name);
        if (!current) return;
        current.delete(onFlag);
        if (current.size === 0) {
          listeners.delete(name);
        }
      });
    }

    timer = setTimeout(finish, safeTimeout);
  });
}
