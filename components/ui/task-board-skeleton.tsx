import { CardSkeleton, Skeleton, StatRowSkeleton } from "@/components/ui/skeleton";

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
        <div key={i} className="mb-4 break-inside-avoid">
          <CardSkeleton />
        </div>
      ))}
    </div>
  );
}

/**
 * Compact KPI row skeleton above the masonry.
 */
export function TaskBoardStatSkeleton() {
  return <StatRowSkeleton count={3} />;
}

export { Skeleton, CardSkeleton, StatRowSkeleton };
