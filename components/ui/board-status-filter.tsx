"use client";

import {
  BOARD_FILTER_OPTIONS,
  type BoardFilterId,
} from "@/lib/market/board-filter";
import { Pressable } from "@/components/motion/pressable";

/**
 * Dashboard status filter chips (claims / open / working / submitted / review / paid).
 * Inputs: active filter, optional counts, onChange. Output: accessible chip row.
 */
export function BoardStatusFilter({
  value,
  counts,
  onChange,
  className = "",
}: {
  value: BoardFilterId;
  counts?: Partial<Record<BoardFilterId, number>>;
  onChange: (next: BoardFilterId) => void;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`.trim()}
      role="tablist"
      aria-label="Filter board by status"
    >
      {BOARD_FILTER_OPTIONS.map((opt) => {
        const active = value === opt.id;
        const count = counts?.[opt.id];
        return (
          <Pressable
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              active
                ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink"
                : "border-mist-line bg-white text-ink-mute hover:border-ink/30 hover:text-ink dark:border-white/10 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-white/30 dark:hover:text-white"
            }`}
            onClick={() => onChange(opt.id)}
          >
            <span>{opt.label}</span>
            {typeof count === "number" ? (
              <span
                className={`tabular-nums ${
                  active ? "text-white/80 dark:text-ink/70" : "text-ink-faint"
                }`}
              >
                {count}
              </span>
            ) : null}
          </Pressable>
        );
      })}
    </div>
  );
}
