import type { ReactNode } from "react";

/**
 * Pinterest-style board: pins pack down columns instead of stretching to one row height.
 * One column on small screens, two from `sm`, three from `lg`.
 * Inputs: pin children (use `MasonryPin` so a card is not split across columns).
 * Output: a multi-column layout element.
 * Errors: none.
 */
export function Masonry({ children }: { children: ReactNode }) {
  return (
    <div data-layout="masonry" className="columns-1 gap-4 sm:columns-2 lg:columns-3">
      {children}
    </div>
  );
}

/**
 * One masonry pin. Stays in a single column and keeps its own height.
 * Inputs: card content, optional extra classes.
 * Output: a column item with a bottom gap.
 * Errors: none.
 */
export function MasonryPin({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-enter
      className={`mb-4 inline-block w-full break-inside-avoid ${className}`.trim()}
    >
      {children}
    </div>
  );
}
