"use client";

import { useEffect, useState } from "react";
import { UsdcMark } from "@/components/brand/usdc-mark";
import { PageEnter } from "@/components/motion/page-enter";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { PayoutBadgePill } from "@/components/ui/status-badge";
import { TxHashLink, TxHashText } from "@/components/ui/tx-hash-text";
import { useLiveWalletBalance } from "@/lib/live/use-live-wallet-balance";
import type { MockPayout } from "@/lib/mock/data";

type WorkerMe = {
  ensName: string;
  githubLogin: string;
  payoutAddress: string | null;
  ensResolvedAddress?: string | null;
  balanceAddress?: string | null;
  payeeMismatch?: boolean;
};

/**
 * Formats a whole-dollar USDC payout amount for the table.
 * Inputs: amountUsd ($1 = 1 USDC). Output: display string. Errors: none.
 */
function formatUsdcAmount(amountUsd: number): string {
  return amountUsd.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
}

/**
 * Formats live Sepolia USDC balance for the header chip.
 * Inputs: formatted token string. Output: display string. Errors: none.
 */
function formatLiveUsdc(formatted: string): string {
  const n = Number(formatted);
  if (!Number.isFinite(n)) return formatted;
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/**
 * Worker payments — live Sepolia rows for this ENSv2 payee, USDC mark + wallet balance.
 */
export default function WorkerPayoutsPage() {
  const [worker, setWorker] = useState<WorkerMe | null>(null);
  const [rows, setRows] = useState<MockPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** On-chain payee (ENS resolve) — where USDC was sent — not only the linked wallet. */
  const balanceAddress =
    worker?.balanceAddress ??
    worker?.ensResolvedAddress ??
    worker?.payoutAddress ??
    null;
  const { balance: liveBalance, loading: balanceLoading } =
    useLiveWalletBalance(balanceAddress, 15_000);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const [meRes, payRes] = await Promise.all([
          fetch("/api/workers/me", { cache: "no-store" }),
          fetch("/api/payouts", { cache: "no-store" }),
        ]);
        const me = (await meRes.json()) as {
          connected?: boolean;
          worker?: WorkerMe | null;
          error?: string;
        };
        const pay = (await payRes.json()) as {
          payouts?: MockPayout[];
          error?: string;
        };

        if (cancelled) return;

        if (!meRes.ok || !me.connected || !me.worker) {
          setWorker(null);
          setRows([]);
          setError(me.error ?? "Connect GitHub as a worker to see payments.");
          return;
        }

        const ens = me.worker.ensName.trim().toLowerCase();
        const all = payRes.ok ? (pay.payouts ?? []) : [];
        const mine = all.filter(
          (p) => p.workerEns.trim().toLowerCase() === ens,
        );

        setWorker(me.worker);
        setRows(mine);
        if (!payRes.ok) {
          setError(pay.error ?? "Could not load payouts.");
        }
      } catch {
        if (!cancelled) {
          setWorker(null);
          setRows([]);
          setError("Could not load payments.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const allowed = rows.filter((p) => p.badge === "allowed").length;
  const waiting = rows.filter((p) => p.badge === "waiting").length;
  const blocked = rows.filter((p) => p.badge === "blocked").length;
  const usdcSymbol = liveBalance?.token?.symbol ?? "USDC";
  const liveUsdc =
    liveBalance?.token != null
      ? formatLiveUsdc(liveBalance.token.formatted)
      : null;

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Sepolia"
        title="Payments"
        description={
          worker
            ? `Payee ${worker.ensName}`
            : "Live USDC settlements to your assigned ENS"
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="success">{allowed} received</Chip>
            <Chip tone="neutral">{waiting} waiting</Chip>
            <Chip tone="danger">{blocked} blocked</Chip>
            {balanceAddress ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-mist-line bg-mist-inset px-3 py-1 text-[13px] font-semibold tabular-nums text-ink dark:border-white/10 dark:text-white">
                <UsdcMark size={16} title={usdcSymbol} />
                {balanceLoading && liveUsdc == null
                  ? "…"
                  : liveUsdc != null
                    ? `${liveUsdc} ${usdcSymbol}`
                    : `— ${usdcSymbol}`}
              </span>
            ) : null}
            {worker?.payeeMismatch ? (
              <Chip tone="danger">ENS payee ≠ linked wallet</Chip>
            ) : null}
          </div>
        }
      />

      {error ? (
        <p className="text-[13px] text-ink-mute" role="status">
          {error}
        </p>
      ) : null}
      {worker?.payeeMismatch ? (
        <p className="text-[13px] text-ink-mute" role="status">
          Balance is for the ENS payee address (where USDC was sent). Your linked
          wallet differs — ask the organiser to rewrite{" "}
          <span className="font-mono">{worker.ensName}</span> to your linked wallet,
          or reconnect with the wallet that owns that name.
        </p>
      ) : null}

      <DataTableShell
        footer={
          loading
            ? "Loading…"
            : worker
              ? `${rows.length} rows · ${worker.ensName} · Sepolia USDC`
              : "Connect as worker to load payments"
        }
      >
        <thead>
          <tr>
            <Th>Task</Th>
            <Th>From</Th>
            <Th>Payee</Th>
            <Th className="text-right">USDC</Th>
            <Th>Status</Th>
            <Th>Detail</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <Tr>
              <Td colSpan={6}>
                <p className="py-4 text-[13px] text-ink-mute">Loading payments…</p>
              </Td>
            </Tr>
          ) : rows.length === 0 ? (
            <Tr>
              <Td colSpan={6}>
                <p className="py-4 text-[13px] text-ink-mute">
                  No live payments yet for this ENS.
                </p>
              </Td>
            </Tr>
          ) : (
            rows.map((p) => {
              const shortTx = p.txHash
                ? `${p.txHash.slice(0, 10)}…${p.txHash.slice(-6)}`
                : null;
              return (
                <Tr key={p.id}>
                  <Td>
                    <p className="font-mono text-[13px] font-medium text-ink dark:text-white">
                      {p.taskId}
                    </p>
                  </Td>
                  <Td>
                    <p className="font-mono text-[12px] font-medium text-ink dark:text-white">
                      {p.organiserEns ?? "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-faint">
                      organiser fund
                    </p>
                  </Td>
                  <Td>
                    <p className="font-mono text-[13px] font-medium text-ink dark:text-white">
                      {p.workerEns}
                    </p>
                    {worker?.githubLogin ? (
                      <p className="mt-0.5 text-[11px] text-ink-faint">
                        @{worker.githubLogin}
                      </p>
                    ) : null}
                  </Td>
                  <Td className="text-right">
                    <span className="inline-flex items-center justify-end gap-1.5 font-semibold tabular-nums text-ink dark:text-white">
                      <UsdcMark size={16} title="USDC" />
                      {formatUsdcAmount(p.amountUsd)}
                    </span>
                  </Td>
                  <Td>
                    <PayoutBadgePill badge={p.badge} />
                  </Td>
                  <Td>
                    {p.reason ? (
                      <p className="text-[13px] text-ink-mute">
                        <TxHashText text={p.reason} />
                      </p>
                    ) : null}
                    {shortTx && p.txHash ? (
                      <p className="mt-0.5">
                        <TxHashLink
                          txHash={p.txHash}
                          className="text-[11px] text-ink-faint text-sky-deep"
                        />
                      </p>
                    ) : null}
                    {!p.reason && !shortTx ? (
                      <span className="text-[12px] text-ink-faint">—</span>
                    ) : null}
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </DataTableShell>
    </PageEnter>
  );
}
