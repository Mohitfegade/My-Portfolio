export function GithubSkeleton() {
  return (
    <section
      id="github"
      aria-label="Loading GitHub activity"
      className="relative min-h-[700px] w-full scroll-mt-24 bg-[var(--bg)] pt-28 pb-24 text-[var(--ink)]"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="h-12 w-72 rounded-xl bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
          <div className="h-4 w-56 rounded-full bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
        </div>

        <div
          style={{
            background: "linear-gradient(180deg, #FFFDF8 0%, #F5F1EA 100%)",
          }}
          className="rounded-[28px] border-[1.5px] border-[#14110F] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[3fr_4fr_3fr]">
            <div className="flex flex-col items-center gap-5">
              <div className="h-12 w-40 rounded-xl bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
              <div className="h-[220px] w-[220px] rounded-full bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
            </div>

            <div className="flex items-center justify-center">
              <div className="h-[340px] w-[340px] rounded-full border-2 border-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
            </div>

            <div className="space-y-4">
              <div className="h-5 w-40 rounded bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
              <div className="h-44 rounded-xl bg-[#E9E3DA]/65 animate-pulse motion-reduce:animate-none" />
              <div className="h-28 rounded-xl bg-[#E9E3DA]/65 animate-pulse motion-reduce:animate-none" />
            </div>
          </div>

          <div className="my-8 h-px w-full bg-[#14110F]/12" />

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 rounded-xl bg-[#E9E3DA]/70 animate-pulse motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default GithubSkeleton;
