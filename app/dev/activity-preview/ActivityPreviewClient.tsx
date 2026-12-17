"use client";

import { useState } from "react";
import FlipStage from "@/components/activity/FlipStage";
import type { PanelModel } from "@/lib/activity/types";

export default function ActivityPreviewClient({
  panels,
}: {
  panels: PanelModel[];
}) {
  const [slowMotion, setSlowMotion] = useState(false);
  const [activePanelId, setActivePanelId] = useState<string>(
    panels[0]?.id ?? "github",
  );

  const activePanel =
    panels.find((panel) => panel.id === activePanelId) ?? panels[0];

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 text-[#14110F] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1344px] space-y-6">
        <header className="space-y-4 border-b-2 border-[#14110F] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FF6A13] px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#14110F] shadow-[0_3px_0_#14110F]">
                Dev Only
              </span>
              <span className="inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3.5 py-1 font-mono text-xs font-medium text-[#14110F] shadow-[0_3px_0_#14110F]">
                [DEV FIXTURE] · {panels.length} Platforms
              </span>
              <span className="inline-flex items-center rounded-full border border-[#D8D0C4] bg-[#FFFDF8] px-3 py-1 font-mono text-xs text-[#14110F]/80">
                Isolated from production routes
              </span>
            </div>

            <button
              type="button"
              aria-pressed={slowMotion}
              onClick={() => setSlowMotion((prev) => !prev)}
              className={[
                "inline-flex items-center gap-2 rounded-full border-2 border-[#14110F] px-4 py-1.5 font-mono text-xs font-bold shadow-[0_3px_0_#14110F] transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]",
                slowMotion
                  ? "bg-[#14110F] text-[#FFFDF8]"
                  : "bg-[#FFFDF8] text-[#14110F]",
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className={[
                  "h-2 w-2 rounded-full",
                  slowMotion ? "bg-[#FF6A13]" : "bg-[#14110F]/35",
                ].join(" ")}
              />
              Slow motion x4
            </button>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl tracking-tight text-[#14110F] sm:text-4xl">
                Activity &amp; FlipStage Preview
              </h1>
              <p className="mt-1 font-sans text-sm text-[#14110F]/75">
                Inspecting <code className="font-mono">&lt;FlipStage /&gt;</code>{" "}
                with deterministic fixture models from{" "}
                <code className="font-mono">lib/activity/fixtures.ts</code>.
              </p>
            </div>

            {activePanel ? (
              <div
                aria-label="Active fixture platform metadata"
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D8D0C4] bg-[#FFFDF8] px-3.5 py-2 font-mono text-xs text-[#14110F]"
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full border border-[#14110F]/30"
                  style={{ backgroundColor: activePanel.accent }}
                />
                <span className="font-bold">{activePanel.label}</span>
                <span className="text-[#14110F]/45">·</span>
                <span>{activePanel.header.identity}</span>
                <span className="text-[#14110F]/45">·</span>
                <span>status: {activePanel.status}</span>
                <span className="text-[#14110F]/45">·</span>
                <span>{activePanel.ring.ticks.length} ticks</span>
                <span className="text-[#14110F]/45">·</span>
                <span>{activePanel.rows.length} rows</span>
                <span className="text-[#14110F]/45">·</span>
                <span>{activePanel.stats.length} stats</span>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {panels.map((panel) => {
              const isActive = panel.id === activePanel?.id;
              return (
                <div
                  key={panel.id}
                  className={[
                    "flex items-center justify-between rounded-xl border px-3.5 py-2 font-mono text-xs transition-colors",
                    isActive
                      ? "border-[#14110F] bg-[#FFFDF8] font-semibold text-[#14110F]"
                      : "border-[#D8D0C4] bg-[#E9E3DA]/45 text-[#14110F]/75",
                  ].join(" ")}
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: panel.accent }}
                    />
                    {panel.label} ({panel.header.identity})
                  </span>
                  <span>
                    {panel.ring.centerValue} · {panel.stats.length} stats
                  </span>
                </div>
              );
            })}
          </div>
        </header>

        <section aria-label="Activity FlipStage Fixture Preview">
          <FlipStage
            panels={panels}
            slowMotion={slowMotion}
            showSwitcher={true}
            onActiveTabChange={setActivePanelId}
          />
        </section>
      </div>
    </main>
  );
}
