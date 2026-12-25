import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-6 py-20 text-[#14110F]">
      <div className="w-full max-w-xl rounded-3xl border border-[#14110F]/12 bg-[#fefdfd] p-8 shadow-sm sm:p-12">
        <div className="mb-6 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#14110F] font-sans text-lg font-extrabold tracking-tight text-[#FAF7F2]"
          >
            M<span className="text-[#FF6A13]">.</span>
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#14110F]/60">
            Error 404
          </span>
        </div>

        <h1 className="font-display text-6xl leading-none tracking-tight sm:text-7xl">
          Page not found<span className="text-[#FF6A13]">.</span>
        </h1>

        <p className="mt-4 text-base leading-relaxed text-[#14110F]/75 sm:text-lg">
          The page you are looking for does not exist or may have been moved.
          Head back home or explore the featured projects.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#14110F] px-6 py-3 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#FF6A13]"
          >
            Back to home
          </Link>
          <Link
            href="/#projects"
            className="inline-flex items-center justify-center rounded-full border border-[#14110F]/20 bg-transparent px-6 py-3 text-sm font-medium text-[#14110F] transition-colors hover:border-[#14110F]"
          >
            View projects
          </Link>
        </div>
      </div>
    </main>
  );
}
