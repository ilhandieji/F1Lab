import { archiveMaxWidthClass } from "@/components/ui/layout-classes";

const bar = "rounded bg-ink-3";

/** Placeholder with the same frame as <CinemaStill>/<PageHero>, so the page does not jump when it loads. */
export function HeroSkeleton({ tall = true }: { tall?: boolean }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden bg-ink-0 ${tall ? "h-[68svh] min-h-[30rem] max-h-[46rem]" : "h-[56svh] min-h-[24rem] max-h-[40rem]"}`}>
      <div className={`mx-auto flex h-full w-full ${archiveMaxWidthClass} animate-pulse flex-col justify-end px-4 pb-14 md:px-6`}>
        <div className={`${bar} h-3 w-32`} />
        <div className={`${bar} mt-5 h-16 w-2/3 md:h-24`} />
        <div className={`${bar} mt-4 h-4 w-1/3`} />
      </div>
    </div>
  );
}

export function StatStripSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid animate-pulse grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 xl:grid-cols-8">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="border-t border-line pt-3">
          <div className={`${bar} h-3 w-16`} />
          <div className={`${bar} mt-3 h-9 w-14`} />
        </div>
      ))}
    </div>
  );
}

export function HeadingSkeleton() {
  return (
    <div aria-hidden="true" className="mb-6 animate-pulse border-t border-line pt-5">
      <div className={`${bar} h-3 w-24`} />
      <div className={`${bar} mt-3 h-8 w-56`} />
    </div>
  );
}

export function RowsSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <ul aria-hidden="true" className="grid animate-pulse border-t border-line">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex min-h-16 items-center gap-4 border-b border-line px-2">
          <div className="h-11 w-11 rounded-xl bg-ink-3" />
          <div className="flex-1">
            <div className={`${bar} h-4 w-40`} />
            <div className={`${bar} mt-2 h-3 w-24`} />
          </div>
          <div className={`${bar} h-5 w-12`} />
        </li>
      ))}
    </ul>
  );
}
