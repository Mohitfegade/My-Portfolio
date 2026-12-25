import { notFound } from "next/navigation";
import HeroTagsLabClient from "./HeroTagsLabClient";

export default function HeroTagsLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <HeroTagsLabClient />;
}
