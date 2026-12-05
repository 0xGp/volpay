"use client";

import { useCallback, useEffect, useState } from "react";
import type { LiveWalletBalance } from "@/lib/wallet/balance";

/**
 * Polls live Sepolia balances for a payout wallet.
 * Inputs: address + optional pollMs. Outputs: balance + reload.
 */
export function useLiveWalletBalance(
  address: string | null | undefined,
  pollMs = 15_000,
) {
  const [balance, setBalance] = useState<LiveWalletBalance | null>(null);
  const [loading, setLoading] = useState(Boolean(address));

  const reload = useCallback(async () => {
    const addr = address?.trim().toLowerCase() ?? "";
    if (!/^0x[0-9a-f]{40}$/.test(addr)) {
      setBalance(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/wallet/balance?address=${encodeURIComponent(addr)}`,
        { cache: "no-store" },
      );
      const data = (await res.json()) as LiveWalletBalance & { error?: string };
      if (!res.ok) {
        setBalance({
          address: addr,
          eth: "0",
          ethWei: "0",
          token: null,
          source: "unavailable",
          error: data.error ?? "Failed to load balance",
        });
        return;
      }
      setBalance(data);
    } catch {
      setBalance({
        address: addr,
        eth: "0",
        ethWei: "0",
        token: null,
        source: "unavailable",
        error: "Failed to load balance",
      });
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!address || !pollMs || pollMs < 3000) return;
    const id = window.setInterval(() => {
      void reload();
    }, pollMs);
    return () => window.clearInterval(id);
  }, [address, pollMs, reload]);

  return { balance, loading, reload };
}
