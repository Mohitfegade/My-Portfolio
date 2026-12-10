"use client";

import { memo, useState } from "react";

export interface LogoChipProps {
  src?: string;
  fallback: string;
  size?: number;
  className?: string;
}

/**
 * Circular flat-vector chip that renders a skill/tool SVG logo with a crisp mono initial fallback.
 */
function LogoChipComponent({
  src,
  fallback,
  size = 28,
  className,
}: LogoChipProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);
  const showImage = Boolean(src) && !failed;
  const fallbackLetter = fallback.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      aria-hidden="true"
      className={[
        "pointer-events-none inline-flex shrink-0 select-none items-center justify-center rounded-full border-[1.5px] border-[#14110F] bg-[#FFFDF8]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        width: size,
        height: size,
        padding: 5,
      }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-contain"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span
          className="font-mono font-bold leading-none text-[#14110F]"
          style={{ fontSize: Math.max(10, Math.round(size * 0.42)) }}
        >
          {fallbackLetter}
        </span>
      )}
    </span>
  );
}

export const LogoChip = memo(LogoChipComponent);

export default LogoChip;
