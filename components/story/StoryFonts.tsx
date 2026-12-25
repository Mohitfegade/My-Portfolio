import type { ReactNode } from "react";
import { storyFontVariables } from "@/lib/fonts";

export function StoryFonts({ children }: { children: ReactNode }) {
  return <div className={`${storyFontVariables} contents`}>{children}</div>;
}

export default StoryFonts;
