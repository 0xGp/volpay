"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/chip";
import {
  MARKET_TAG_SUGGESTIONS,
  MAX_MARKET_TAGS,
  marketTagLabel,
  normalizeMarketTags,
  slugifyMarketTag,
} from "@/lib/market/tags";

/**
 * Type-to-add market tags (max 3). Shows chips as you add; Enter or comma commits.
 */
export function MarketTagPicker({
  value,
  onChange,
  disabled = false,
  placeholder = "Type a tag — e.g. cybersecurity",
}: {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const tags = normalizeMarketTags(value);
  const atCap = tags.length >= MAX_MARKET_TAGS;

  function commit(raw: string) {
    if (disabled || atCap) return;
    const slug = slugifyMarketTag(raw);
    if (!slug) return;
    if (tags.includes(slug)) {
      setDraft("");
      return;
    }
    onChange(normalizeMarketTags([...tags, slug]));
    setDraft("");
  }

  function remove(tag: string) {
    if (disabled) return;
    onChange(tags.filter((t) => t !== tag));
  }

  return (
    <div className="space-y-2">
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              disabled={disabled}
              onClick={() => remove(tag)}
              className="disabled:opacity-40"
              title="Remove tag"
            >
              <Chip tone="info">{marketTagLabel(tag)} ×</Chip>
            </button>
          ))}
        </div>
      ) : null}

      <input
        value={draft}
        disabled={disabled || atCap}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commit(draft.replace(/,/g, ""));
          } else if (e.key === "Backspace" && !draft && tags.length > 0) {
            remove(tags[tags.length - 1]!);
          }
        }}
        onBlur={() => {
          if (draft.trim()) commit(draft);
        }}
        placeholder={atCap ? "Max 3 tags" : placeholder}
        className="input-field focus-ring"
        autoComplete="off"
        aria-label="Add market tag"
      />

      {!atCap ? (
        <div className="flex flex-wrap gap-1.5">
          {MARKET_TAG_SUGGESTIONS.filter((s) => !tags.includes(s)).map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              className="disabled:opacity-40"
              onClick={() => commit(s)}
            >
              <Chip tone="neutral">+ {marketTagLabel(s)}</Chip>
            </button>
          ))}
        </div>
      ) : null}

      <p className="text-[12px] text-ink-mute">
        {tags.length}/{MAX_MARKET_TAGS} — type and press Enter. Match = same tag on task and
        worker.
      </p>
    </div>
  );
}
