import { HERO_READY_MAX_WAIT_MS } from "@/lib/preloader/config";
import { finishPreloaderHandoff } from "@/lib/preloader/handoff";

/**
 * Waits until the live hero beneath the overlay is painted in its final state:
 * fonts loaded, hero portrait image decoded/complete, then two rAF ticks.
 * Always resolves within `maxWaitMs` so the overlay can never hang.
 */
export function waitForHeroReady(
  maxWaitMs: number = HERO_READY_MAX_WAIT_MS,
): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();

  const waitTwoFrames = () =>
    new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    });

  const readyWork = (async () => {
    const tasks: Promise<unknown>[] = [];

    if (document.fonts?.ready) {
      tasks.push(document.fonts.ready.catch(() => {}));
    }

    const heroImg = document.querySelector<HTMLImageElement>("#home img");
    if (heroImg && !heroImg.complete) {
      tasks.push(
        new Promise<void>((resolve) => {
          const done = () => resolve();
          heroImg.addEventListener("load", done, { once: true });
          heroImg.addEventListener("error", done, { once: true });
        }),
      );
    }

    await Promise.all(tasks);
    await waitTwoFrames();
  })();

  const timeoutWork = new Promise<void>((resolve) => {
    window.setTimeout(resolve, maxWaitMs);
  });

  return Promise.race([readyWork, timeoutWork]);
}

/**
 * Toggles `inert` on top-level page landmarks behind the preloader overlay.
 */
export function setBackgroundInert(inert: boolean): void {
  if (typeof document === "undefined") return;
  const targets = document.querySelectorAll<HTMLElement>(
    "body > main, body > header, body > footer",
  );
  targets.forEach((el) => {
    if (inert) {
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("inert");
    }
  });
}

export function lockPageScroll(locked: boolean): void {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  const body = document.body;
  if (locked) {
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
  } else {
    html.style.overflow = "";
    body.style.overflow = "";
  }
}

/**
 * Final preloader cleanup: unlocks scroll, restores interactivity,
 * removes `data-handoff`, sets `data-preloader="off"`, writes session flag,
 * and dispatches `preloader:done`.
 */
export function completePreloaderCleanup(): void {
  lockPageScroll(false);
  setBackgroundInert(false);
  finishPreloaderHandoff();
}
