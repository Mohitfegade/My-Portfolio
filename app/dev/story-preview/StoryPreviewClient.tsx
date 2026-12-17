"use client";

import { useMemo, useRef } from "react";
import { FlipBook } from "@/components/book/FlipBook";
import {
  GoldSeal,
  InkStamp,
  MrzStrip,
  NameTag,
  PostageCorner,
  Postcard,
  RoleStamp,
  RouteStamp,
  RubberStamp,
} from "@/components/book/art";
import { LightboxHost } from "@/components/story/Lightbox";
import { StoryViewerHost } from "@/components/story/StoryViewer";
import {
  StampsTransportProvider,
  type StampsTransport,
} from "@/components/story/useStamps";
import { FIXTURE_INITIAL_STAMPS } from "@/lib/story/fixtures";
import type { Spread, StampInfo } from "@/lib/story/types";

export default function StoryPreviewClient({
  spreads,
}: {
  spreads: Spread[];
}) {
  const storeRef = useRef<Record<string, StampInfo>>({
    ...FIXTURE_INITIAL_STAMPS,
  });

  const fakeTransport = useMemo<StampsTransport>(
    () => ({
      async getStamps(ids) {
        const result: Record<string, StampInfo> = {};
        for (const id of ids) {
          result[id] = storeRef.current[id] ?? { count: 0, mine: false };
        }
        return { enabled: true, stamps: result };
      },
      async setStamp(id, on) {
        const prev = storeRef.current[id] ?? { count: 0, mine: false };
        const nextCount =
          prev.mine === on
            ? prev.count
            : Math.max(0, prev.count + (on ? 1 : -1));
        const updated: StampInfo = { count: nextCount, mine: on };
        storeRef.current[id] = updated;
        return { ok: true, stamp: updated };
      },
    }),
    [],
  );

  return (
    <StampsTransportProvider transport={fakeTransport}>
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 text-[#14110F] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1280px] space-y-10">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14110F] pb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border-2 border-[#14110F] bg-[#FF6A13] px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-[#14110F]">
                Dev Only
              </span>
              <span className="rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3.5 py-1 font-mono text-xs font-medium">
                [DEV FIXTURE] · Legacy Passport + In-Memory Stamps
              </span>
            </div>
            <h1 className="font-display text-2xl uppercase tracking-tight sm:text-3xl">
              Story Passport Preview
            </h1>
          </header>

          <FlipBook spreads={spreads} initialOpenIndex={1} />

          {/* Storybook-style SVG Art & Stamps Gallery */}
          <section
            aria-label="Passport SVG Art Gallery"
            className="rounded-2xl border-2 border-[#14110F] bg-[#FFFDF8] p-6"
          >
            <h2 className="mb-4 font-display text-2xl uppercase tracking-tight">
              Art &amp; Stamps Gallery
            </h2>
            <div className="grid grid-cols-2 items-center gap-6 sm:grid-cols-4 lg:grid-cols-5">
              <RoleStamp id="gal-role" role="Campus Ambassador" color="#FF6A13" />
              <RouteStamp id="gal-route" city="Pune" direction="ARRIVAL" color="#2458B8" />
              <RubberStamp id="gal-shipped" text="SHIPPED" color="#2F855A" />
              <RubberStamp id="gal-coming" text="COMING UP" variant="dashed" color="#14110F" />
              <InkStamp id="gal-exit" text="EXIT 2026 - CLEARED" color="#FF6A13" />
              <GoldSeal id="gal-seal" text="PEOPLE'S PICK" className="h-24 w-24" />
              <NameTag id="gal-tag" name="SAMPLE" className="h-auto w-32" />
              <Postcard id="gal-card" city="Pune" className="h-auto w-36" />
              <PostageCorner id="gal-corner" variant="corner" color="#14110F" className="h-16 w-16" />
              <div className="col-span-2">
                <MrzStrip id="gal-mrz" fullName="Sample Builder" />
              </div>
            </div>
          </section>
        </div>

        <LightboxHost />
        <StoryViewerHost />
      </main>
    </StampsTransportProvider>
  );
}
