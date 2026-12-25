"use client";

import { useRef, type ReactNode } from "react";
import HeroShader from "./hero/HeroShader";
import HeroTagsMount from "./hero/HeroTagsMount";
import HeroDecor from "./HeroDecor";
import HeroHeadline from "./HeroHeadline";
import HeroPortrait from "./HeroPortrait";
import PortraitParticles from "./PortraitParticles";
import portraitDissolveData from "@/data/portraitDissolve.json";
import { siteData } from "@/data/site";

export interface HeroProps {
  portraitSrc?: string;
  children?: ReactNode;
}

const PORTRAIT_STAGE_CLASS =
  "absolute bottom-0 left-[calc(50%+var(--portrait-x,0px))] -translate-x-1/2 aspect-[4/5] h-[calc(90svh*var(--portrait-scale,1))] lg:h-[calc(150svh*var(--portrait-scale,1))] lg:max-h-[calc(200svh-96px)]";

export function Hero({ portraitSrc, children }: HeroProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const resolvedDissolveSrc = portraitSrc ?? siteData.portrait.dissolvedSrc;

  return (
    <section
      id="home"
      ref={heroRef}
      aria-label="Introduction"
      className="relative min-h-[100svh] w-full overflow-x-clip bg-[var(--bg)] text-[var(--ink)] [--portrait-scale:1.1] [--portrait-x:0px] [--headline-scale:0.86] lg:[--portrait-scale:0.98] lg:[--headline-scale:0.92]"
    >
      <div
        className="pointer-events-none absolute inset-0 z-bg bg-[var(--bg)]"
        aria-hidden="true"
      />

      <div
        data-intentional-motion="true"
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <HeroShader heroRef={heroRef} />
      </div>

      <div
        data-intentional-motion="true"
        className="pointer-events-none absolute inset-0 z-decor"
        aria-hidden="true"
      >
        <HeroDecor />
      </div>

      <div
        data-intentional-motion="true"
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <HeroTagsMount heroRef={heroRef} />
      </div>

      <div className="relative z-[10] flex w-full justify-center pt-24 lg:px-4 lg:absolute lg:inset-x-0 lg:top-[58%] lg:-translate-y-1/2 lg:pt-0">
        <HeroHeadline />
      </div>

      <div className={`${PORTRAIT_STAGE_CLASS} z-portrait`}>
        <HeroPortrait
          src={resolvedDissolveSrc}
          fallbackSrc={siteData.portrait.src}
          alt={siteData.portrait.alt}
        />
      </div>

      <div
        data-hero-free="true"
        className={`${PORTRAIT_STAGE_CLASS} z-[25] pointer-events-none`}
      >
        <PortraitParticles
          imageSrc={siteData.portrait.src}
          dissolveSrc={resolvedDissolveSrc}
          dissolveData={portraitDissolveData}
        />
      </div>

      {children}
    </section>
  );
}

export default Hero;
