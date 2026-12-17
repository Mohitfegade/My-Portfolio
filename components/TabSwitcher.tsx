"use client";

import { useRef, type KeyboardEvent } from "react";
import type { PanelModel } from "@/lib/activity/types";

export interface TabSwitcherProps {
  panels: readonly Pick<PanelModel, "id" | "label" | "accent" | "iconKey">[];
  activeId: string;
  onSelect: (id: string) => void;
  getTabId?: (id: string) => string;
  getPanelId?: (id: string) => string;
}

function PlatformIcon({ iconKey }: { iconKey: PanelModel["iconKey"] }) {
  if (iconKey === "github") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
        />
      </svg>
    );
  }

  if (iconKey === "leetcode") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0"
      >
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-3.5 w-3.5 shrink-0"
    >
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

const defaultTabId = (id: string) => `activity-tab-${id}`;
const defaultPanelId = (id: string) => `activity-panel-${id}`;

export function TabSwitcher({
  panels,
  activeId,
  onSelect,
  getTabId = defaultTabId,
  getPanelId = defaultPanelId,
}: TabSwitcherProps) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  if (panels.length === 0) return null;

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + panels.length) % panels.length;
    } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % panels.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = panels.length - 1;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    const targetPanel = panels[nextIndex];
    if (!targetPanel) return;

    onSelect(targetPanel.id);
    tabRefs.current[targetPanel.id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Activity platforms"
      className="mb-4 flex flex-wrap items-center justify-start gap-2"
    >
      {panels.map((panel, index) => {
        const isActive = panel.id === activeId;

        return (
          <button
            key={panel.id}
            ref={(node) => {
              tabRefs.current[panel.id] = node;
            }}
            type="button"
            role="tab"
            id={getTabId(panel.id)}
            aria-selected={isActive}
            aria-controls={getPanelId(panel.id)}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelect(panel.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] ${
              isActive
                ? "border-[#14110F] bg-[#14110F] text-[#FFFDF8]"
                : "border-[#14110F]/20 bg-[#FFFDF8] text-[#14110F]/80 hover:border-[#14110F]"
            }`}
          >
            <PlatformIcon iconKey={panel.iconKey} />
            <span>{panel.label}</span>
            <span
              aria-hidden="true"
              style={{ backgroundColor: panel.accent }}
              className="h-1.5 w-1.5 shrink-0 rounded-full"
            />
          </button>
        );
      })}
    </div>
  );
}

export default TabSwitcher;
