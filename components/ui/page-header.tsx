import type { ReactNode } from "react";

/**
 * Dashboard page title block — template hierarchy (h1 + mute subcopy + actions).
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div
      data-enter
      className="flex flex-wrap items-end justify-between gap-4"
    >
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? <p className="label-caps text-sky-deep dark:text-sky-soft">{eyebrow}</p> : null}
        <h1 className="mt-1 font-display text-h1 font-semibold text-ink dark:text-white">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 text-body text-ink-mute dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
