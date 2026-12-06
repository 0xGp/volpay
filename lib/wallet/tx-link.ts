/**
 * Sepolia explorer helpers for transaction hashes in UI copy.
 */

const TX_HASH_RE = /\b(0x[a-fA-F0-9]{64})\b/g;

/**
 * Builds a Sepolia Etherscan URL for a transaction hash.
 * Inputs: tx hash (with or without 0x). Output: explorer URL, or null if invalid.
 */
export function sepoliaTxUrl(txHash: string | null | undefined): string | null {
  const raw = (txHash ?? "").trim();
  if (!/^0x[a-fA-F0-9]{64}$/.test(raw) && !/^[a-fA-F0-9]{64}$/.test(raw)) {
    return null;
  }
  const hash = raw.startsWith("0x") ? raw : `0x${raw}`;
  return `https://sepolia.etherscan.io/tx/${hash}`;
}

/**
 * Shortens a tx hash for table / notification display.
 * Inputs: full hash. Output: 0xabc…def style, or empty.
 */
export function shortTxHash(txHash: string | null | undefined): string {
  const raw = (txHash ?? "").trim();
  if (raw.length < 12) return raw;
  return `${raw.slice(0, 10)}…${raw.slice(-6)}`;
}

/**
 * Whether a string looks like a 32-byte hex tx hash.
 */
export function isTxHash(value: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(value.trim());
}

/**
 * Splits free text into plain segments and tx-hash segments for linkifying.
 * Inputs: body text. Output: ordered parts. Errors: none.
 */
export function splitTextWithTxHashes(
  text: string,
): Array<{ type: "text" | "tx"; value: string }> {
  const parts: Array<{ type: "text" | "tx"; value: string }> = [];
  let last = 0;
  const re = new RegExp(TX_HASH_RE.source, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      parts.push({ type: "text", value: text.slice(last, match.index) });
    }
    parts.push({ type: "tx", value: match[1]! });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    parts.push({ type: "text", value: text.slice(last) });
  }
  if (parts.length === 0 && text) {
    parts.push({ type: "text", value: text });
  }
  return parts;
}

/**
 * Appends a tx hash to notification body copy when present.
 * Inputs: reason + optional hash. Output: body string for desk notifications.
 */
export function notificationBodyWithTx(
  reason: string,
  txHash: string | null | undefined,
): string {
  const base = reason.trim();
  const hash = (txHash ?? "").trim();
  if (!hash || !isTxHash(hash)) return base;
  if (base.includes(hash)) return base;
  return base ? `${base} · tx ${hash}` : `tx ${hash}`;
}
