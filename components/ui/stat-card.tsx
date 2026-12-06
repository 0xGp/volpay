import type { ReactNode } from "react";

const tones = {
  lilac: "bg-mist-inset dark:bg-white/5",
  sky: "bg-mist-inset dark:bg-white/5",
  white: "bg-white dark:bg-[#111827]",
} as const;

/**
 * Compact KPI chip for dashboard headers.
 * Inputs: label, value, optional hint/icon/tone.
 * Output: flat inline metric tile (not a large card).
 */
export function StatCard({
  label,
  value,
  hint,
  tone = "white",
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: keyof typeof tones;
  icon?: ReactNode;
}) {
  return (
    <div
      data-enter
      className={`flex min-w-0 flex-1 items-center gap-3 border border-mist-line px-3 py-2 dark:border-white/10 ${tones[tone]}`}
    >
      {icon ? (
        <div className="shrink-0 text-ink-mute dark:text-slate-300">{icon}</div>
      ) : null}
      <div className="min-w-0">
        <p className="label-caps truncate">{label}</p>
        <div className="mt-0.5 flex items-baseline gap-2">
          <p className="font-display text-title font-semibold tabular-nums text-ink dark:text-white">
            {value}
          </p>
          {hint ? (
            <p className="truncate text-[11px] font-medium text-ink-mute dark:text-slate-400">
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
