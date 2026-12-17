import { notFound } from "next/navigation";
import FlipLabClient from "./FlipLabClient";

export default function DevFlipLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <FlipLabClient />;
}
