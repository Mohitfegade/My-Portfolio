"use client";

import { useRef } from "react";
import { useScroll } from "framer-motion";
import aboutData from "@/data/about";
import type { AboutData } from "@/types/about";
import AboutIntro from "./AboutIntro";
import AboutPortraitCard from "./AboutPortraitCard";
import SectionDivider from "./SectionDivider";

export interface AboutSectionProps {
  data?: AboutData;
}

export function AboutSection({ data = aboutData }: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.92", "start 0.18"],
  });

  return (
    <section
      ref={sectionRef}
      id="about"
      aria-label="About"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-28 pb-24 text-[var(--ink)]"
    >
      <SectionDivider variant="hero-to-about" className="-mt-16 mb-14" />

      <div className="mx-auto max-w-[1200px] px-6 sm:px-8 lg:px-10">
        <p className="mb-6 inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[var(--ink)]/75">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
          />
          <span>{data.eyebrow}</span>
        </p>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <AboutIntro
            statement={data.statement}
            highlightedPhrases={data.highlightedPhrases}
            bio={data.bio}
            scrollProgress={scrollYProgress}
            className="order-2 lg:order-1 lg:col-span-7"
          />

          <AboutPortraitCard
            src={data.portrait.src}
            alt={data.portrait.alt}
            caption={data.portrait.caption}
            className="order-1 lg:order-2 lg:col-span-5"
          />
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
