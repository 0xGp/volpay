"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CircleHelp, Copy, RefreshCw } from "lucide-react";
import { UsdcMark } from "@/components/brand/usdc-mark";
import { Pressable } from "@/components/motion/pressable";
import { FundInfoModal } from "@/components/payout/fund-info-modal";
import { WalletFundSkeleton } from "@/components/ui/skeleton";

interface OrganiserFund {
  organiserEns: string;
  depositedUsd: number;
  reservedUsd: number;
  availableUsd: number;
}

interface TreasuryBalance {
  address: string | null;
  token: {
    symbol: string;
    decimals: number;
    formatted: string;
    raw: string;
  } | null;
  source: "live" | "unavailable";
  error?: string;
}

interface FundResponse {
  fund?: OrganiserFund;
  treasury?: TreasuryBalance;
  creditedUsd?: number;
  error?: string;
}

/**
 * Shortens a 0x address for display.
 * Inputs: address. Output: truncated string. Errors: none.
 */
function shortAddress(value: string): string {
  if (value.length < 12) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/**
 * Modern wallet desk: treasury on top, USDC mark, fund, compact credit, info modal.
 * Inputs: none. Output: wallet UI. Errors: shown inline.
 */
export function OrganiserFundPanel() {
  const [fund, setFund] = useState<OrganiserFund | null>(null);
  const [treasury, setTreasury] = useState<TreasuryBalance | null>(null);
  const [txHash, setTxHash] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const balanceRef = useRef<HTMLDivElement>(null);

  const treasuryAddress =
    treasury?.address ||
    process.env.NEXT_PUBLIC_BLOXCHAIN_ACCOUNT_ADDRESS?.trim() ||
    "";

  /**
   * Loads on-chain treasury balance and this organiser's ledger.
   * Inputs: none. Output: none. Errors: shown in the panel.
   */
  const refresh = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch("/api/organiser/fund", { cache: "no-store" });
      const data = (await res.json()) as FundResponse;
      if (!res.ok) {
        setError(data.error ?? "Could not load balances.");
        return;
      }
      setFund(data.fund ?? null);
      setTreasury(data.treasury ?? null);
      setError(null);
    } catch {
      setError("Could not load balances.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (loading || !balanceRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        balanceRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", clearProps: "transform" },
      );
    });
    return () => ctx.revert();
  }, [loading]);

  /**
   * Copies the treasury address. Inputs: none. Output: none. Errors: none.
   */
  async function copyTreasury(): Promise<void> {
    if (!treasuryAddress.startsWith("0x")) return;
    try {
      await navigator.clipboard.writeText(treasuryAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  /**
   * Credits a verified transfer. Dollars come from the Transfer log.
   * Inputs: form fields. Output: none. Errors: shown in the panel.
   */
  async function credit(): Promise<void> {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/organiser/fund", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ txHash }),
      });
      const data = (await res.json()) as FundResponse;
      if (!res.ok) {
        setError(data.error ?? "Deposit not credited.");
        return;
      }
      setFund(data.fund ?? null);
      setTreasury(data.treasury ?? null);
      setMessage(data.creditedUsd ? `+$${data.creditedUsd} credited` : "Credited");
      setTxHash("");
    } catch {
      setError("Deposit not credited.");
    } finally {
      setBusy(false);
    }
  }

  const usdcAmount = treasury?.token?.formatted ?? (treasury?.source === "live" ? "0" : "—");
  const usdcSymbol = treasury?.token?.symbol ?? "USDC";

  if (loading) {
    return <WalletFundSkeleton />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mist-line bg-mist-inset/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
        <div className="min-w-0">
          <p className="label-caps">Treasury</p>
          <p className="mt-0.5 truncate font-mono text-[13px] text-ink dark:text-white">
            {treasuryAddress.startsWith("0x") ? treasuryAddress : "Not deployed"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Pressable
            type="button"
            className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
            onClick={() => void copyTreasury()}
            disabled={!treasuryAddress.startsWith("0x")}
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
            {copied ? "Copied" : shortAddress(treasuryAddress || "—")}
          </Pressable>
          <Pressable
            type="button"
            className="btn-ghost p-2"
            aria-label="What you need to know"
            onClick={() => setInfoOpen(true)}
          >
            <CircleHelp className="h-4 w-4" strokeWidth={1.75} />
          </Pressable>
        </div>
      </div>

      <div ref={balanceRef} className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-mist-line bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <UsdcMark size={44} title={usdcSymbol} />
            <div>
              <p className="label-caps">In account</p>
              <p className="font-display text-3xl font-semibold tracking-tight text-ink dark:text-white">
                {usdcAmount}
              </p>
            </div>
          </div>
          <p className="mt-3 text-[12px] text-ink-mute">{usdcSymbol} · Sepolia</p>
        </div>

        <div className="rounded-2xl border border-mist-line bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <p className="label-caps">Your fund</p>
          <p className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink dark:text-white">
            {fund ? `$${fund.availableUsd}` : "—"}
          </p>
          <p className="mt-3 text-[12px] text-ink-mute">
            {fund
              ? `${fund.organiserEns} · $${fund.reservedUsd} reserved`
              : "Link wallet ENS"}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block min-w-0 flex-1 space-y-1.5">
          <span className="label-caps">Deposit tx</span>
          <input
            value={txHash}
            onChange={(event) => setTxHash(event.target.value)}
            placeholder="0x…"
            className="input-field focus-ring font-mono"
          />
        </label>
        <div className="flex gap-2">
          <Pressable
            type="button"
            className="btn-ghost p-3"
            aria-label="Refresh balances"
            disabled={busy}
            onClick={() => void refresh()}
          >
            <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} strokeWidth={1.75} />
          </Pressable>
          <Pressable
            type="button"
            className="btn-primary whitespace-nowrap px-5"
            disabled={busy || !txHash.trim()}
            onClick={() => void credit()}
          >
            {busy ? "Reading…" : "Credit"}
          </Pressable>
        </div>
      </div>

      {message ? <p className="text-[13px] text-[#15803D]">{message}</p> : null}
      {error ? <p className="text-[13px] text-[#C5221F]">{error}</p> : null}

      <Link href="/organiser/payouts" className="btn-ghost inline-flex justify-center">
        View payouts
      </Link>

      <FundInfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  );
}
