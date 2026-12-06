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
 * Organiser payouts — only rows funded by this organiser's ENS.
 * Other organisers' deposits and payouts stay out of this desk.
 */
export default function PayoutsPage() {
  const [live, setLive] = useState<MockPayout[]>([]);
  const [organiserEns, setOrganiserEns] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const linkRes = await fetch("/api/identity/link", { cache: "no-store" });
        const link = linkRes.ok
          ? ((await linkRes.json()) as {
              identity?: { ensName?: string | null } | null;
            })
          : {};
        const ens = link.identity?.ensName?.trim().toLowerCase() ?? null;
        if (cancelled) return;
        setOrganiserEns(ens);

        const url = ens
          ? `/api/payouts?organiserEns=${encodeURIComponent(ens)}`
          : "/api/payouts";
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setLive([]);
          return;
        }
        const data = (await res.json()) as { payouts?: MockPayout[] };
        if (!cancelled) setLive(data.payouts ?? []);
      } catch {
        if (!cancelled) {
          setLive([]);
          setOrganiserEns(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = live;
  const allowed = rows.filter((p) => p.badge === "allowed").length;
  const blocked = rows.filter((p) => p.badge === "blocked").length;
  const waiting = rows.filter((p) => p.badge === "waiting").length;

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        title="Payouts"
        description={
          organiserEns
            ? `Your fund only · ${organiserEns}. Other organisers pay from their own ENS.`
            : "Governed account results. Connect as organiser to see only your fund."
        }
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
          loading
            ? "Loading…"
            : rows.length === 0
              ? organiserEns
                ? `No payouts from ${organiserEns} yet`
                : "No live payouts yet · request one from proof review"
              : `${rows.length} payout rows · ${organiserEns ?? "all organisers"} · Bloxchain allowlist`
        }
      >
        <thead>
          <tr>
            <Th>Task</Th>
            <Th>Worker</Th>
            <Th>From</Th>
            <Th className="text-right">Amount</Th>
            <Th>Status</Th>
            <Th>Detail</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const shortTx = p.txHash
              ? `${p.txHash.slice(0, 10)}…${p.txHash.slice(-6)}`
              : null;
            return (
              <Tr key={p.id}>
                <Td>
                  <p className="font-medium text-ink dark:text-white">{p.taskId}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-mute">
                    live payout
                  </p>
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
                <Td>
                  <p className="font-mono text-[12px] text-ink-mute">
                    {p.organiserEns ?? "—"}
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
