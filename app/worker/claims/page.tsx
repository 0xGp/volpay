"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { ClaimStatusPill } from "@/components/ui/status-badge";
import type { ClaimStatus, MockTaskClaim } from "@/lib/mock/data";

type ClaimRow = MockTaskClaim & {
  title?: string;
  bountyUsd?: number | null;
  repo?: string | null;
};

/**
 * Maps claim status to a short table label.
 * Inputs: ClaimStatus. Output: Pending | Assigned | Declined.
 */
function claimStatusLabel(status: ClaimStatus): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "accepted":
      return "Assigned";
    case "rejected":
      return "Declined";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

/**
 * Formats claim createdAt for the table.
 * Inputs: ISO string. Output: locale date/time. Errors: falls back to raw string.
 */
function formatClaimedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Worker claims — table of agent/manual market claims with Pending / Assigned / Declined pills.
 */
export default function WorkerClaimsPage() {
  const [rows, setRows] = useState<ClaimRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ens, setEns] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    /**
     * Loads enriched worker claims from `/api/workers/me`.
     */
    async function loadClaims() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/workers/me", { cache: "no-store" });
        const data = (await res.json()) as {
          connected?: boolean;
          worker?: { ensName?: string } | null;
          claims?: ClaimRow[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.connected) {
          setRows([]);
          setEns(null);
          setError(data.error ?? "Connect GitHub as a worker to see claims.");
          return;
        }
        setEns(data.worker?.ensName ?? null);
        setRows(data.claims ?? []);
      } catch {
        if (!cancelled) {
          setRows([]);
          setEns(null);
          setError("Could not load claims.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadClaims();
    const id = window.setInterval(() => {
      void loadClaims();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const pending = rows.filter((r) => r.status === "pending").length;
  const assigned = rows.filter((r) => r.status === "accepted").length;
  const declined = rows.filter((r) => r.status === "rejected").length;

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Market"
        title="Claims"
        description={
          ens
            ? `Your interest on listed bounties · ${ens}`
            : "When the agent (or you) claims a listing, it shows here as Pending until the organiser assigns you."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="neutral">{pending} pending</Chip>
            <Chip tone="success">{assigned} assigned</Chip>
            <Chip tone="danger">{declined} declined</Chip>
          </div>
        }
      />

      {error ? (
        <p className="text-[13px] text-ink-mute" role="status">
          {error}
        </p>
      ) : null}

      <DataTableShell
        footer={
          loading
            ? "Loading…"
            : ens
              ? `${rows.length} claim${rows.length === 1 ? "" : "s"} · ${ens}`
              : "Connect as worker to load claims"
        }
      >
        <thead>
          <tr>
            <Th>Listing</Th>
            <Th>Payee</Th>
            <Th className="text-right">Bounty</Th>
            <Th>Status</Th>
            <Th>Claimed</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <Tr>
              <Td colSpan={5}>
                <p className="py-4 text-[13px] text-ink-mute">Loading claims…</p>
              </Td>
            </Tr>
          ) : rows.length === 0 ? (
            <Tr>
              <Td colSpan={5}>
                <p className="py-4 text-[13px] text-ink-mute">
                  No claims yet. Turn the Dev agent on and Take over, or Claim a listing from{" "}
                  <Link href="/worker" className="font-semibold underline underline-offset-2">
                    Bounties
                  </Link>
                  .
                </p>
              </Td>
            </Tr>
          ) : (
            rows.map((row) => {
              const href =
                row.status === "accepted"
                  ? `/worker/tasks/${row.taskId}`
                  : `/worker`;
              const title = row.title?.trim() || row.taskId;
              return (
                <Tr key={row.id}>
                  <Td>
                    <Link
                      href={href}
                      className="font-medium text-ink underline-offset-2 hover:underline dark:text-white"
                      title={claimStatusLabel(row.status)}
                    >
                      {title}
                    </Link>
                    {row.repo ? (
                      <p className="mt-0.5 font-mono text-[11px] text-ink-faint">{row.repo}</p>
                    ) : (
                      <p className="mt-0.5 font-mono text-[11px] text-ink-faint">{row.taskId}</p>
                    )}
                  </Td>
                  <Td>
                    <p className="font-mono text-[13px] font-medium text-ink dark:text-white">
                      {row.workerEns}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-faint">
                      @{row.workerGithubLogin}
                    </p>
                  </Td>
                  <Td className="text-right">
                    <span className="font-semibold tabular-nums text-ink dark:text-white">
                      {row.bountyUsd != null ? `$${row.bountyUsd}` : "—"}
                    </span>
                  </Td>
                  <Td>
                    <ClaimStatusPill status={row.status} />
                  </Td>
                  <Td>
                    <p className="text-[13px] text-ink-mute">
                      {formatClaimedAt(row.createdAt)}
                    </p>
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
