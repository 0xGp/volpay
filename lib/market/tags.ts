/**
 * Market skill tags: free-typed (max 3), rules-based exact match after normalize.
 */

/** Max tags on a task listing or worker agent profile. */
export const MAX_MARKET_TAGS = 3;

/**
 * Suggested examples (optional UI hints — users type any tag).
 */
export const MARKET_TAG_SUGGESTIONS = [
  "cybersecurity",
  "software",
  "smart-contracts",
  "frontend",
  "devops",
  "research",
] as const;

/** @deprecated Prefer free-typed strings; kept for older imports. */
export const MARKET_TAG_CATALOG = MARKET_TAG_SUGGESTIONS.map((id) => ({
  id,
  label: id
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" "),
}));

export type MarketTagId = string;

/**
 * Slugifies one tag: trim, lower, spaces→hyphens, strip junk. Empty → "".
 */
export function slugifyMarketTag(raw: string): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
}

/**
 * Normalizes a tag list: slugify, unique, capped at MAX_MARKET_TAGS.
 * Inputs: raw strings. Outputs: up to 3 slug tags. Errors: none.
 */
export function normalizeMarketTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const key = slugifyMarketTag(String(item ?? ""));
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length >= MAX_MARKET_TAGS) break;
  }
  return out;
}

/**
 * Display label for a tag (hyphens → spaces, title-ish).
 */
export function marketTagLabel(id: string): string {
  if (!id) return "";
  return id
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Rules match: true when worker and task share at least one normalized tag.
 */
export function tagsMatch(
  taskTags: readonly string[] | null | undefined,
  workerTags: readonly string[] | null | undefined,
): boolean {
  const task = normalizeMarketTags(taskTags ?? []);
  const worker = normalizeMarketTags(workerTags ?? []);
  if (task.length === 0 || worker.length === 0) return false;
  const workerSet = new Set(worker);
  return task.some((t) => workerSet.has(t));
}

/**
 * Lists overlapping tag ids (for UI / claim snapshot).
 */
export function overlappingTags(
  taskTags: readonly string[] | null | undefined,
  workerTags: readonly string[] | null | undefined,
): string[] {
  const task = normalizeMarketTags(taskTags ?? []);
  const worker = new Set(normalizeMarketTags(workerTags ?? []));
  return task.filter((t) => worker.has(t));
}
