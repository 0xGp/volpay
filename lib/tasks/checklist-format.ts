/**
 * Normalises pasted checklist text into one item per line.
 * Splits on newlines and on ` / ` separators (e.g. "A / B / C").
 * Does not split bare path slashes like `/api/session`.
 */

/**
 * Turns free-form checklist paste into trimmed item lines.
 * Inputs: raw textarea / clipboard text. Output: checklist items. Errors: none.
 */
export function formatChecklistLines(raw: string): string[] {
  // ` /` with a following space (or end) is an item separator; `/api/...` stays intact.
  const withBreaks = raw.replace(/(?:\s+\/)+(?=\s|$)/g, "\n");
  return withBreaks
    .split(/\r\n|\r|\n/)
    .map((part) => part.trim().replace(/^(\*|-|•)\s+/, "").trim())
    .filter((part) => part.length > 0);
}

/**
 * Formats checklist paste as newline-separated textarea value.
 * Inputs: raw text. Output: one item per line. Errors: none.
 */
export function formatChecklistText(raw: string): string {
  return formatChecklistLines(raw).join("\n");
}
