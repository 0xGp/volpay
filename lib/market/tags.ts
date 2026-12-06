/**
 * Market skill tags: fixed catalog, max 3 per task / worker. Rules-based match (no LLM).
 */

/** Max tags on a task listing or worker agent profile. */
export const MAX_MARKET_TAGS = 3;

/**
 * Allowed market tags (stable ids). UI shows the label.
 * Limited catalog so matching stays deterministic for the demo.
 */
export const MARKET_TAG_CATALOG = [
  { id: "cybersecurity", label: "Cybersecurity" },
  { id: "software", label: "Software" },
  { id: "smart-contracts", label: "Smart contracts" },
  { id: "frontend", label: "Frontend" },
  { id: "devops", label: "DevOps" },
  { id: "research", label: "Research" },
] as const;

export type MarketTagId = (typeof MARKET_TAG_CATALOG)[number]["id"];

const TAG_ID_SET = new Set<string>(MARKET_TAG_CATALOG.map((t) => t.id));

/**
 * Returns true when `id` is in the market tag catalog.
 */
export function isMarketTagId(id: string): id is MarketTagId {
  return TAG_ID_SET.has(id);
}

/**
 * Normalizes a tag list: known ids only, unique, capped at MAX_MARKET_TAGS.
 * Inputs: raw strings (ids or labels). Outputs: up to 3 catalog ids.
 * Errors: none.
 */
export function normalizeMarketTags(raw: unknown): MarketTagId[] {
  if (!Array.isArray(raw)) return [];
  const out: MarketTagId[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const key = String(item ?? "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-");
    if (!key || seen.has(key) || !isMarketTagId(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length >= MAX_MARKET_TAGS) break;
  }
  return out;
}

/**
 * Display label for a tag id (falls back to the id).
 */
export function marketTagLabel(id: string): string {
  const hit = MARKET_TAG_CATALOG.find((t) => t.id === id);
  return hit?.label ?? id;
}

/**
 * Rules match: true when worker and task share at least one tag.
 * Empty task tags → no match (organiser must tag listings).
 * Empty worker tags → no match (human must set profile tags first).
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
): MarketTagId[] {
  const task = normalizeMarketTags(taskTags ?? []);
  const worker = new Set(normalizeMarketTags(workerTags ?? []));
  return task.filter((t) => worker.has(t));
}
