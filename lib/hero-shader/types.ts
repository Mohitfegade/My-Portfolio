export type HeroShaderMode = "background" | "portrait";
export type Quality = 0 | 1 | 2; // 0 low, 1 medium, 2 high

export interface HeroRenderer {
  setProgress(p: number): void; // 0..1 scroll through the hero
  setVelocity(v: number): void; // smoothed, normalized -1..1
  render(timeSec: number): void;
  resize(cssW: number, cssH: number, dpr: number): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

export interface HeroRendererOpts {
  mode: HeroShaderMode;
  palette: { bg: string; ink: string; accent: string };
  portrait?: {
    img: HTMLImageElement;
    rect?: { x: number; y: number; w: number; h: number };
  };
  scale?: number;
  onFirstFrame?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}
