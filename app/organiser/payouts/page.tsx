"use client";

import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { PayoutBadgePill } from "@/components/ui/status-badge";
import { TxHashLink, TxHashText } from "@/components/ui/tx-hash-text";
import { profileLabelForEns, type MockPayout } from "@/lib/mock/data";

/**
 * Clean payouts table with status pills and allowlist outcomes.
 * Live agent requests are listed before the fixture rows.
 */
export default function PayoutsPage() {
  const [live, setLive] = useState<MockPayout[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/payouts", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { payouts?: MockPayout[] };
        if (!cancelled) setLive(data.payouts ?? []);
      } catch {
        if (!cancelled) setLive([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = live.length > 0 ? live : [];
  const allowed = rows.filter((p) => p.badge === "allowed").length;
  const blocked = rows.filter((p) => p.badge === "blocked").length;
  const waiting = rows.filter((p) => p.badge === "waiting").length;

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        title="Payouts"
        description="Governed account results. Blocked rows show allowlist enforcement."
        actions={
          <div className="flex flex-wrap gap-2">
            <Chip tone="success">{allowed} allowed</Chip>
            <Chip tone="neutral">{waiting} waiting</Chip>
            <Chip tone="danger">{blocked} blocked</Chip>
          </div>
        }
      />

      <DataTableShell
        footer={
          rows.length === 0
            ? "No live payouts yet · request one from proof review"
            : `${rows.length} payout rows · Bloxchain allowlist enforced`
        }
      >
        <thead>
          <tr>
            <Th>Task</Th>
            <Th>Worker</Th>
            <Th className="text-right">Amount</Th>
            <Th>Status</Th>
            <Th>Detail</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const shortTx = p.txHash ? `${p.txHash.slice(0, 10)}…${p.txHash.slice(-6)}` : null;
            return (
              <Tr key={p.id}>
                <Td>
                  <p className="font-medium text-ink dark:text-white">{p.taskId}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-mute">live payout</p>
                </Td>
                <Td>
                  <p className="text-[13px] font-medium text-ink dark:text-white">
                    {p.workerEns.startsWith("0x")
                      ? p.workerEns.slice(0, 10) + "…"
                      : profileLabelForEns(p.workerEns)}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-mute">
                    pay → {p.workerEns}
                  </p>
                </Td>
                <Td className="text-right tabular-nums font-semibold text-ink dark:text-white">
                  ${p.amountUsd}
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
                  {p.mergeCommitSha ? (
                    <p className="mt-0.5 break-all font-mono text-[11px] text-ink-faint">
                      {p.mergeCommitSha}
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
          })}
        </tbody>
      </DataTableShell>
    </PageEnter>
  );
}
