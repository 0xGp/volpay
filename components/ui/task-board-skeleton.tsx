/**
 * Pulse placeholders for the organiser bounty board while live tasks load.
 */
export function TaskBoardSkeleton({ pins = 4 }: { pins?: number }) {
  return (
    <div
      className="columns-1 gap-4 sm:columns-2 lg:columns-3"
      aria-busy="true"
      aria-label="Loading task board"
    >
      {Array.from({ length: pins }, (_, i) => (
        <div
          key={i}
          className="mb-4 break-inside-avoid rounded-card border border-mist-line bg-white p-4 dark:border-white/10 dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-2/3 animate-pulse rounded bg-mist-inset" />
            <div className="h-5 w-14 animate-pulse rounded-full bg-mist-inset" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-mist-inset" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-mist-inset" />
            <div className="h-3 w-2/5 animate-pulse rounded bg-mist-inset" />
          </div>
          <div className="mt-4 flex gap-2">
            <div className="h-6 w-20 animate-pulse rounded-full bg-mist-inset" />
            <div className="h-6 w-16 animate-pulse rounded-full bg-mist-inset" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Compact KPI row skeleton above the masonry.
 */
export function TaskBoardStatSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-card border border-mist-line bg-white p-4 dark:border-white/10 dark:bg-[#111827]"
        >
          <div className="h-3 w-16 animate-pulse rounded bg-mist-inset" />
          <div className="mt-3 h-7 w-12 animate-pulse rounded bg-mist-inset" />
          <div className="mt-2 h-2.5 w-24 animate-pulse rounded bg-mist-inset" />
        </div>
      ))}
    </div>
  );
}
