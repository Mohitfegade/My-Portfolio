import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HeroShaderLabClient from "./HeroShaderLabClient";

export const metadata: Metadata = {
  title: "Dev Hero Shader & GSAP Lab",
  robots: { index: false, follow: false },
};

export default function DevHeroShaderLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <HeroShaderLabClient />;
}
