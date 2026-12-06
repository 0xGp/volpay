"use client";

import { PageEnter } from "@/components/motion/page-enter";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { PayoutBadgePill } from "@/components/ui/status-badge";
import { TxHashLink, TxHashText } from "@/components/ui/tx-hash-text";
import {
  getPayoutsForWorker,
  getTask,
  MOCK_WORKER,
  MOCK_WORKER_WALLET,
} from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session-store";

/**
 * Worker payments-received table — ENSv2 payee only (not personal ENS).
 */
export default function WorkerPayoutsPage() {
  const session = useMockSession();
  const githubLogin = session.workerGithub?.login ?? MOCK_WORKER.github.login;
  const rows = getPayoutsForWorker(MOCK_WORKER.ens);
  const allowed = rows.filter((p) => p.badge === "allowed").length;
  const waiting = rows.filter((p) => p.badge === "waiting").length;
  const blocked = rows.filter((p) => p.badge === "blocked").length;

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Agent wallet"
        title="Payments received"
        description={`Settlements to ${MOCK_WORKER.ens} (ENSv2). Profile @${githubLogin}${
          MOCK_WORKER.personalEns ? ` · personal ${MOCK_WORKER.personalEns} is not the payee` : ""
        }.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Chip tone="success">{allowed} received</Chip>
            <Chip tone="neutral">{waiting} waiting</Chip>
            <Chip tone="danger">{blocked} blocked</Chip>
            <Chip tone="info">
              ${MOCK_WORKER_WALLET.balanceUsd} {MOCK_WORKER_WALLET.tokenLabel}
            </Chip>
          </div>
        }
      />

      <DataTableShell
        footer={`${rows.length} rows · payee ${MOCK_WORKER.ens} · Bloxchain allowlist`}
      >
        <thead>
          <tr>
            <Th>Task</Th>
            <Th>Payee ENSv2</Th>
            <Th className="text-right">Amount</Th>
            <Th>Status</Th>
            <Th>Detail</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <Tr>
              <Td colSpan={5}>
                <p className="py-4 text-[13px] text-ink-mute">No payments yet for this ENSv2.</p>
              </Td>
            </Tr>
          ) : (
            rows.map((p) => {
              const task = getTask(p.taskId);
              const shortTx = p.txHash
                ? `${p.txHash.slice(0, 10)}…${p.txHash.slice(-6)}`
                : null;
              return (
                <Tr key={p.id}>
                  <Td>
                    <p className="font-medium text-ink dark:text-white">
                      {task?.title ?? p.taskId}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-mute">{p.taskId}</p>
                  </Td>
                  <Td>
                    <p className="font-mono text-[13px] font-medium text-ink dark:text-white">
                      {p.workerEns}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-faint">
                      @{githubLogin}
                    </p>
                  </Td>
                  <Td className="text-right font-semibold tabular-nums text-ink dark:text-white">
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
