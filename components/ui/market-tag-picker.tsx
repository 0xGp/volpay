"use client";

import { Chip } from "@/components/ui/chip";
import {
  MARKET_TAG_CATALOG,
  MAX_MARKET_TAGS,
  type MarketTagId,
} from "@/lib/market/tags";

/**
 * Toggle picker for up to 3 catalog market tags (create-task / agent profile).
 */
export function MarketTagPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: string[];
  onChange: (next: MarketTagId[]) => void;
  disabled?: boolean;
}) {
  const selected = new Set(value);

  function toggle(id: MarketTagId) {
    if (disabled) return;
    if (selected.has(id)) {
      onChange(value.filter((t) => t !== id) as MarketTagId[]);
      return;
    }
    if (value.length >= MAX_MARKET_TAGS) return;
    onChange([...value, id] as MarketTagId[]);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {MARKET_TAG_CATALOG.map((tag) => {
          const on = selected.has(tag.id);
          const blocked = !on && value.length >= MAX_MARKET_TAGS;
          return (
            <button
              key={tag.id}
              type="button"
              disabled={disabled || blocked}
              onClick={() => toggle(tag.id)}
              className="disabled:opacity-40"
              aria-pressed={on}
            >
              <Chip tone={on ? "info" : "neutral"}>{tag.label}</Chip>
            </button>
          );
        })}
      </div>
      <p className="text-[12px] text-ink-mute">
        {value.length}/{MAX_MARKET_TAGS} tags — rules match needs at least one overlap.
      </p>
    </div>
  );
}
