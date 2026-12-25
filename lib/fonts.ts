import {
  Anton,
  Caveat,
  DotGothic16,
  Instrument_Serif,
  JetBrains_Mono,
  Space_Grotesk,
} from "next/font/google";

// Above-the-fold fonts: preloaded in <head> for immediate hero/nav/body paint.
export const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
  adjustFontFallback: true,
  preload: true,
});

export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
  adjustFontFallback: true,
  preload: true,
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  adjustFontFallback: true,
  preload: true,
});

// Section-only fonts (Story / Book / Dev Flip Lab): attached lazily via
// `storyFontVariables` on the book container so initial hero load never
// downloads them or triggers post-FCP font swaps above the fold.
export const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
  adjustFontFallback: true,
  preload: false,
});

export const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
  adjustFontFallback: true,
  preload: false,
});

export const dotGothic = DotGothic16({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dotgothic16",
  display: "swap",
  adjustFontFallback: true,
  preload: false,
});

// Global above-the-fold font variables (attached to <html> in app/layout.tsx).
export const fontVariables = [
  anton.variable,
  spaceGrotesk.variable,
  jetbrainsMono.variable,
].join(" ");

// Story / Passport Book font variables (attached via <StoryFonts> in StorySection).
export const storyFontVariables = [
  instrumentSerif.variable,
  caveat.variable,
  dotGothic.variable,
].join(" ");
