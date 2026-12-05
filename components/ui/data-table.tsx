import type { ReactNode } from "react";

/**
 * Flat bordered table shell for dashboard lists.
 * Inputs: optional caption/actions and table children.
 * Output: overflow-safe bordered table container.
 */
export function DataTableShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div data-enter className="surface overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">{children}</table>
      </div>
      {footer ? (
        <div className="border-t border-mist-line px-4 py-3 text-[12px] text-ink-mute dark:border-white/10">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

/** Header cell for clean dashboard tables. */
export function Th({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`border-b border-mist-line bg-mist-inset px-4 py-3 text-caption font-medium uppercase tracking-wide text-ink-faint dark:border-white/10 dark:bg-white/5 ${className}`.trim()}
    >
      {children}
    </th>
  );
}

/** Body cell for clean dashboard tables. */
export function Td({
  children,
  className = "",
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={`border-b border-mist-line px-4 py-3.5 align-middle text-body text-ink dark:border-white/10 dark:text-slate-200 ${className}`.trim()}
    >
      {children}
    </td>
  );
}

/** Hoverable table row. */
export function Tr({ children }: { children: ReactNode }) {
  return (
    <tr className="transition-colors last:[&>td]:border-b-0 hover:bg-mist-inset/70 dark:hover:bg-white/[0.03]">
      {children}
    </tr>
  );
}
