"use client";

import type { ReactNode } from "react";
import {
  sepoliaTxUrl,
  shortTxHash,
  splitTextWithTxHashes,
} from "@/lib/wallet/tx-link";

/**
 * Clickable Sepolia tx hash (short label, full hash in title).
 * Inputs: hash + optional className. Output: anchor, or null when invalid.
 */
export function TxHashLink({
  txHash,
  className = "",
  children,
}: {
  txHash: string;
  className?: string;
  children?: ReactNode;
}) {
  const href = sepoliaTxUrl(txHash);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={txHash}
      className={`font-mono underline underline-offset-2 hover:opacity-80 ${className}`.trim()}
      onClick={(event) => {
        event.stopPropagation();
      }}
    >
      {children ?? shortTxHash(txHash)}
    </a>
  );
}

/**
 * Renders free text with any embedded 0x…64 tx hashes as Sepolia links.
 * Inputs: text + optional className. Output: inline nodes.
 */
export function TxHashText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const parts = splitTextWithTxHashes(text);
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.type === "text") {
          return <span key={`t-${index}`}>{part.value}</span>;
        }
        return (
          <TxHashLink
            key={`h-${index}-${part.value.slice(0, 10)}`}
            txHash={part.value}
            className="text-sky-deep"
          />
        );
      })}
    </span>
  );
}
