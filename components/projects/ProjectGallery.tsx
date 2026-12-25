"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";

export interface ProjectGalleryItem {
  src: string;
  alt: string;
}

export interface ProjectGalleryProps {
  items: ProjectGalleryItem[];
}

export function ProjectGallery({ items }: ProjectGalleryProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  useEffect(() => {
    if (activeIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIdx(null);
      } else if (e.key === "ArrowRight") {
        setActiveIdx((prev) =>
          prev === null ? 0 : (prev + 1) % items.length,
        );
      } else if (e.key === "ArrowLeft") {
        setActiveIdx((prev) =>
          prev === null ? 0 : (prev - 1 + items.length) % items.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIdx, items.length]);

  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="font-display text-3xl uppercase tracking-tight text-[#14110F]">
        Screenshots
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item, idx) => (
          <button
            key={item.src}
            type="button"
            onClick={() => setActiveIdx(idx)}
            className="group relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#14110F]/12 bg-[#14110F]/5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              loading="lazy"
              sizes="(max-width: 767px) 100vw, 560px"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </button>
        ))}
      </div>

      {activeIdx !== null && items[activeIdx] ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={items[activeIdx].alt}
          onClick={() => setActiveIdx(null)}
          className="fixed inset-0 z-[10050] flex items-center justify-center bg-[#14110F]/92 p-4"
        >
          <button
            type="button"
            onClick={() => setActiveIdx(null)}
            aria-label="Close image preview"
            className="absolute top-5 right-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white hover:bg-white hover:text-[#14110F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative aspect-[16/9] w-full max-w-[1100px] overflow-hidden rounded-xl bg-[#14110F]"
          >
            <Image
              src={items[activeIdx].src}
              alt={items[activeIdx].alt}
              fill
              sizes="(max-width: 1132px) calc(100vw - 32px), 1100px"
              className="object-contain"
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ProjectGallery;
