/**
 * Shared pulse skeletons for cards and profile sections.
 * Match mist-inset / rounded-card desk surfaces (not slate marketplace kits).
 */

/**
 * Single pulse bar. Inputs: className for size/shape. Output: inert placeholder.
 */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-mist-inset dark:bg-white/10 ${className}`.trim()}
      aria-hidden
    />
  );
}

/**
 * Generic surface card skeleton (task / market / wallet pins).
 * Inputs: optional compact for denser pins. Output: bordered card placeholder.
 */
export function CardSkeleton({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-card border border-mist-line bg-white p-4 dark:border-white/10 dark:bg-[#111827] ${className}`.trim()}
      aria-hidden
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <div className={`mt-4 space-y-2 ${compact ? "" : "min-h-[2.5rem]"}`}>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        {!compact ? <Skeleton className="h-3 w-2/5" /> : null}
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}

/**
 * KPI / StatCard row skeleton.
 */
export function StatRowSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="rounded-card border border-mist-line bg-white p-4 dark:border-white/10 dark:bg-[#111827]"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-3 h-7 w-12" />
          <Skeleton className="mt-2 h-2.5 w-24" />
        </div>
      ))}
    </div>
  );
}

/**
 * Identity strip skeleton (settings linked GitHub + wallet card).
 */
export function IdentityCardSkeleton() {
  return (
    <div
      className="flex items-center gap-3 rounded-card border border-mist-line p-4 dark:border-white/10"
      aria-busy="true"
      aria-label="Loading identity"
    >
      <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-2.5 w-3/4" />
      </div>
    </div>
  );
}

/**
 * Worker Profile page skeleton: sidebar identity + agent setup panel.
 */
export function ProfileSkeleton() {
  return (
    <div
      className="grid gap-4 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <section className="surface space-y-4 p-5 lg:col-span-1">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
        </div>
        <div className="rounded-card border border-mist-line p-3 dark:border-white/10">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-2 h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-28" />
        </div>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </section>

      <section className="surface space-y-4 p-5 lg:col-span-2">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-3 w-3/4" />
        <div className="space-y-3 pt-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      </section>
    </div>
  );
}

/**
 * Masonry of card skeletons for desk / public board while tasks load.
 */
export function CardGridSkeleton({
  cards = 4,
  includeProfile = false,
}: {
  cards?: number;
  includeProfile?: boolean;
}) {
  return (
    <div
      className="columns-1 gap-4 sm:columns-2 lg:columns-3"
      aria-busy="true"
      aria-label="Loading cards"
    >
      {includeProfile ? (
        <div className="mb-4 break-inside-avoid">
          <section className="surface space-y-3 p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-40" />
              </div>
            </div>
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-8 w-32 rounded-md" />
          </section>
        </div>
      ) : null}
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="mb-4 break-inside-avoid">
          <CardSkeleton />
        </div>
      ))}
    </div>
  );
}

/**
 * Organiser wallet panel skeleton: treasury, two balance tiles, credit row.
 */
export function WalletFundSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mist-line bg-mist-inset/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-9 w-24 rounded-md" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-mist-line bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
          <Skeleton className="mt-3 h-3 w-24" />
        </div>
        <div className="rounded-2xl border border-mist-line bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-2 h-8 w-16" />
          <Skeleton className="mt-3 h-3 w-32" />
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <Skeleton className="h-10 w-24 rounded-md" />
      </div>
    </div>
  );
}
