import { notFound } from "next/navigation";
import PreloaderLabClient from "./PreloaderLabClient";

export default function PreloaderLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <PreloaderLabClient />;
}
