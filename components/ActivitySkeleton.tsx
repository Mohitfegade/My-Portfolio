export function ActivitySkeleton() {
  return (
    <section
      id="activity"
      aria-label="Loading activity"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-[48px] md:pt-[72px] pb-[48px] md:pb-[56px] text-[var(--ink)]"
    >
      <div className="mx-auto w-full max-w-[1344px] px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="h-10 w-60 max-w-full rounded-xl bg-[#E9E3DA] animate-pulse motion-reduce:animate-none sm:h-12 sm:w-72" />
          <div className="h-4 w-48 max-w-full rounded-full bg-[#E9E3DA] animate-pulse motion-reduce:animate-none sm:w-56" />
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="h-8 w-24 rounded-full bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-28 rounded-full bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-24 rounded-full bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
        </div>

        <div
          style={{
            background: "linear-gradient(180deg, #FFFDF8 0%, #F5F1EA 100%)",
          }}
          className="rounded-[28px] border-[1.5px] border-[#14110F] p-5 sm:p-6 md:h-[760px] lg:h-[540px] lg:px-[36px] lg:py-[28px]"
        >
          <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-2 lg:grid-cols-[minmax(0,28fr)_minmax(0,44fr)_minmax(0,28fr)] lg:gap-6">
            <div className="flex flex-col gap-1">
              <div className="h-4 w-28 max-w-full rounded bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
              <div className="h-3 w-36 max-w-full rounded bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
            </div>

            <div className="flex md:justify-end lg:justify-center">
              <div className="h-3.5 w-52 max-w-full rounded bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
            </div>

            <div className="flex md:col-span-2 lg:col-span-1 lg:justify-end">
              <div className="h-3.5 w-40 max-w-full rounded bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
            </div>
          </div>

          <div className="mt-2 grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_300px] lg:grid-cols-[minmax(0,28fr)_minmax(0,44fr)_minmax(0,28fr)]">
            <div className="flex items-center justify-center">
              <div className="h-24 w-24 rounded-full bg-[#E9E3DA] animate-pulse motion-reduce:animate-none md:h-[128px] md:w-[128px]" />
            </div>

            <div className="flex items-center justify-center">
              <div className="aspect-square w-full max-w-[300px] rounded-full border-2 border-[#E9E3DA] animate-pulse motion-reduce:animate-none md:w-[300px] lg:w-[310px] lg:max-w-[310px]" />
            </div>

            <div className="min-w-0 md:col-span-2 lg:col-span-1">
              <div className="flex flex-col">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex h-[31px] items-center justify-between gap-3 px-1"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-3 w-3 shrink-0 rounded-[3px] bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
                      <div className="h-3.5 w-28 max-w-full rounded bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
                    </div>
                    <div className="h-3.5 w-10 shrink-0 rounded bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
                  </div>
                ))}
              </div>

              <div className="mt-3 flex h-[92px] flex-col justify-between">
                <div className="h-3 w-36 max-w-full rounded bg-[#E9E3DA] animate-pulse motion-reduce:animate-none" />
                <div className="grid h-[70px] grid-cols-7 items-end gap-1.5 sm:gap-2">
                  {[42, 68, 56, 74, 62, 34, 48].map((heightPct, idx) => (
                    <div
                      key={idx}
                      className="flex h-full flex-col items-center justify-end gap-1"
                    >
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[20px] rounded-t-[6px] bg-[#E9E3DA] animate-pulse motion-reduce:animate-none"
                      />
                      <div className="h-2.5 w-3 rounded bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="my-3 h-px w-full bg-[#14110F]/12"
          />

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[62px] rounded-xl bg-[#E9E3DA]/70 animate-pulse motion-reduce:animate-none"
              />
            ))}
          </div>

          <div className="mt-[12px] h-4 w-full max-w-[540px] rounded bg-[#E9E3DA]/80 animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    </section>
  );
}

export default ActivitySkeleton;
