import {
  PRELOADER_DONE_EVENT,
  PRELOADER_SESSION_KEY,
} from "@/lib/preloader/config";

export const HANDOFF_ATTR = "data-handoff";
export const PRELOADER_ATTR = "data-preloader";

/**
 * Returns true when the preloader gate script marked this load for seamless handoff
 * (so the hero skips its own entrance animation and waits to fade in effects).
 */
export function isHandoffActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute(HANDOFF_ATTR) === "on";
}

/**
 * Returns true while the preloader overlay is currently active on the page.
 */
export function isPreloaderActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute(PRELOADER_ATTR) === "on";
}

/**
 * Marks the preloader complete on <html>, persists the session flag,
 * and dispatches the global `preloader:done` event.
 */
export function finishPreloaderHandoff(): void {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.setAttribute(PRELOADER_ATTR, "off");
  html.removeAttribute(HANDOFF_ATTR);
  try {
    window.sessionStorage.setItem(PRELOADER_SESSION_KEY, "1");
  } catch {
    // Ignore storage restrictions
  }
  window.dispatchEvent(new CustomEvent(PRELOADER_DONE_EVENT));
}

/**
 * Generates the tiny synchronous inline gate script placed in `<head>`
 * to avoid any flash of the hero on a first visit, while skipping instantly
 * on return visits, hash links, or bots.
 */
export function buildPreloaderGateScript(bgColor: string): string {
  const safeBg = /^#[0-9a-fA-F]{6}$/.test(bgColor) ? bgColor : "#ebe8e1";
  const key = JSON.stringify(PRELOADER_SESSION_KEY);
  return `(function(){try{var h=document.documentElement;h.style.setProperty('--preloader-bg','${safeBg}');if(window.location.pathname&&window.location.pathname!=='/'){h.setAttribute('${PRELOADER_ATTR}','off');return;}if(window.location.hash&&window.location.hash.length>1){h.setAttribute('${PRELOADER_ATTR}','off');return;}var seen=false;try{seen=window.sessionStorage.getItem(${key})==='1';}catch(e){}if(seen){h.setAttribute('${PRELOADER_ATTR}','off');return;}h.setAttribute('${PRELOADER_ATTR}','on');h.setAttribute('${HANDOFF_ATTR}','on');}catch(e){document.documentElement.setAttribute('${PRELOADER_ATTR}','off');}})();`;
}
