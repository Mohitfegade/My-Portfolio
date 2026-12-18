import { TURN } from "@/lib/book/turnMath";

/**
 * Clones a static page element for 3D turning-leaf slices, stripping all IDs,
 * expensive SVG/CSS filters, and interactive/heavy media elements.
 */
export function prepareSanitizedClone(
  source: HTMLElement,
  pageW: number,
  pageH: number,
  isBackFace: boolean,
): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;
  clone.classList.add("leaf-clone");
  clone.setAttribute("data-turning-clone", "1");

  // Strip all id attributes so cloned slices never collide with live DOM IDs
  clone.removeAttribute("id");
  for (const el of clone.querySelectorAll("[id]")) {
    el.removeAttribute("id");
  }

  // Make clone subtree non-interactive and invisible to assistive tech
  clone.setAttribute("inert", "");
  clone.inert = true;
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("tabindex", "-1");

  // Remove <filter> elements and filter attributes from all cloned SVG/DOM nodes
  clone.removeAttribute("filter");
  for (const filterEl of clone.querySelectorAll("filter")) {
    filterEl.remove();
  }
  for (const filtered of clone.querySelectorAll("[filter]")) {
    filtered.removeAttribute("filter");
  }

  // Replace heavy media elements with lightweight flat placeholders preserving dimensions
  for (const media of clone.querySelectorAll("video, iframe, canvas")) {
    const placeholder = document.createElement("div");
    const existingClass = media.getAttribute("class");
    placeholder.className = existingClass
      ? `${existingClass} leaf-media-placeholder`
      : "leaf-media-placeholder";

    const widthAttr = media.getAttribute("width");
    const heightAttr = media.getAttribute("height");
    if (widthAttr !== null) {
      placeholder.setAttribute("width", widthAttr);
    }
    if (heightAttr !== null) {
      placeholder.setAttribute("height", heightAttr);
    }

    const styleAttr = media.getAttribute("style");
    if (styleAttr !== null) {
      placeholder.setAttribute("style", styleAttr);
      placeholder.style.filter = "";
      placeholder.style.backdropFilter = "";
      placeholder.style.animation = "";
      placeholder.style.transition = "";
    }

    if (widthAttr && !placeholder.style.width) {
      placeholder.style.width = /^\d+(\.\d+)?$/.test(widthAttr)
        ? `${widthAttr}px`
        : widthAttr;
    }
    if (heightAttr && !placeholder.style.height) {
      placeholder.style.height = /^\d+(\.\d+)?$/.test(heightAttr)
        ? `${heightAttr}px`
        : heightAttr;
    }

    placeholder.setAttribute("aria-hidden", "true");
    media.replaceWith(placeholder);
  }

  clone.style.position = "absolute";
  clone.style.top = "0";
  clone.style.left = "0";
  clone.style.width = `${pageW}px`;
  clone.style.height = `${pageH}px`;
  clone.style.margin = "0";
  clone.style.opacity = "1";
  clone.style.pointerEvents = "none";
  clone.style.overflow = "hidden";
  // Static outer 30px / spine 2px corner radii inside the slice window
  clone.style.borderRadius = isBackFace
    ? `${TURN.CORNER_R}px 2px 2px ${TURN.CORNER_R}px`
    : `2px ${TURN.CORNER_R}px ${TURN.CORNER_R}px 2px`;

  return clone;
}

/**
 * Decodes images on a source/clone subtree ahead of the first animated frame,
 * bounded to a 120ms timeout so turns never stall on slow or broken assets.
 */
export async function waitForDecodedImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll("img"));
  if (imgs.length === 0) return;

  const decodePromises: Promise<void>[] = [];
  for (const img of imgs) {
    if (typeof img.decode === "function") {
      decodePromises.push(img.decode().catch(() => {}));
    }
  }
  if (decodePromises.length === 0) return;

  let timerId: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.all(decodePromises),
    new Promise<void>((resolve) => {
      timerId = setTimeout(resolve, 120);
    }),
  ]);
  if (timerId !== undefined) {
    clearTimeout(timerId);
  }
}
