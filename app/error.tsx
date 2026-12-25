"use client";

import Link from "next/link";
import { useEffect } from "react";

function getErrorDigest(error: unknown): string | undefined {
  if (
    error instanceof Error &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
  ) {
    return (error as { digest: string }).digest;
  }
  return undefined;
}

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  const digest = getErrorDigest(error);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg,#FAF7F2)] px-6 py-20 text-[var(--ink,#14110F)]"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#14110F]/12 bg-[#fefdfd] p-8 shadow-sm sm:p-10">
        <p className="font-mono text-xs font-medium tracking-[0.18em] text-[#FF6A13] uppercase">
          Error · Unexpected State
        </p>

        <h1 className="mt-4 font-display text-4xl leading-[1.02] tracking-tight text-[#14110F] sm:text-5xl">
          Something went wrong.
        </h1>

        <p className="mt-4 font-sans text-base leading-relaxed text-[#14110F]/75">
          This view hit an unexpected runtime error. You can try rendering it
          again or head back to the home page.
        </p>

        {digest ? (
          <p className="mt-5 rounded-md border border-[#14110F]/10 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#14110F]/70">
            Reference ID: <span className="text-[#14110F]">{digest}</span>
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#FF6A13] px-5 py-2.5 font-sans text-sm font-semibold text-[#14110F] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            Try again
          </button>

          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-[#14110F]/20 bg-transparent px-5 py-2.5 font-sans text-sm font-medium text-[#14110F] transition-colors hover:bg-[#14110F]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
