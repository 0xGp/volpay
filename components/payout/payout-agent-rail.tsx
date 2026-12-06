"use client";

import { useEffect, useRef, useState } from "react";
import type { AiVerdict, MockPayout, MockProof, MockTask, PayoutBadge } from "@/lib/mock/data";
import type { PullLife } from "@/lib/github/pull-life";
import { buildPayoutRail } from "@/lib/payouts/rail";

interface LiveSnapshot {
  task: MockTask | null;
  proof: MockProof | null;
  payout: MockPayout | null;
  pullLife: PullLife | null;
}

/**
 * Live payout-agent poller.
 * In run mode it signs once when the proof passes. The step list stays off the page.
 * Inputs: task id and mode. Output: nothing visible. Errors: kept off the page.
 */
export function PayoutAgentRail({
  taskId,
  mode,
  onPayout,
  onPaying,
}: {
  taskId: string;
  mode: "run" | "watch";
  onPayout?: (payout: MockPayout | null, task: MockTask | null) => void;
  /** True while the agent POST /payout is in flight. */
  onPaying?: (paying: boolean) => void;
}) {
  const [snap, setSnap] = useState<LiveSnapshot>({
    task: null,
    proof: null,
    payout: null,
    pullLife: null,
  });
  const [signing, setSigning] = useState(false);
  const [fundCovers, setFundCovers] = useState<boolean | null>(null);
  const started = useRef(false);
  const onPayoutRef = useRef(onPayout);
  onPayoutRef.current = onPayout;
  const onPayingRef = useRef(onPaying);
  onPayingRef.current = onPaying;

  useEffect(() => {
    onPayingRef.current?.(signing);
  }, [signing]);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    async function load(): Promise<void> {
      try {
        const [taskRes, payRes, fundRes] = await Promise.all([
          fetch(`/api/tasks/${encodeURIComponent(taskId)}`, { cache: "no-store" }),
          fetch(`/api/tasks/${encodeURIComponent(taskId)}/payout`, { cache: "no-store" }),
          fetch(`/api/tasks/${encodeURIComponent(taskId)}/fund`, { cache: "no-store" }),
        ]);
        if (cancelled) return;
        const taskBody = taskRes.ok
          ? ((await taskRes.json()) as {
              task?: MockTask;
              proof?: MockProof | null;
              pullLife?: PullLife | null;
            })
          : {};
        const payBody = payRes.ok
          ? ((await payRes.json()) as { payout?: MockPayout | null })
          : {};
        const fundBody = fundRes.ok
          ? ((await fundRes.json()) as { covers?: boolean })
          : {};
        setFundCovers(fundBody.covers === true);
        setSnap({
          task: taskBody.task ?? null,
          proof: taskBody.proof ?? null,
          payout: payBody.payout ?? null,
          pullLife: taskBody.pullLife ?? null,
        });
        onPayoutRef.current?.(payBody.payout ?? null, taskBody.task ?? null);
      } catch {
        /* keep the last snapshot; the step list is not shown */
      }
    }

    void load();
    timer = window.setInterval(() => void load(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [taskId]);

  const task = snap.task;
  const proof = snap.proof;
  const github = task?.proofType === "github_security_pr";
  const rejected =
    snap.pullLife === "rejected" || (task?.status === "rejected" && snap.pullLife !== "merged");
  const merged = !github || snap.pullLife === "merged" || Boolean(task?.agentMergeSha);
  const factsOk = Boolean(proof && proof.hardFacts.every((fact) => fact.ok));
  const payeeIsEns = Boolean(task?.workerEns && !task.workerEns.toLowerCase().startsWith("0x"));
  const rail = buildPayoutRail({
    hasTask: Boolean(task),
    hasProof: Boolean(proof),
    factsOk,
    aiVerdict: (proof?.aiVerdict as AiVerdict | undefined) ?? null,
    payeeIsEns,
    merged: merged && !rejected,
    rejected,
    fundCovers: fundCovers !== false,
    payoutBadge: (snap.payout?.badge as PayoutBadge | undefined) ?? null,
    txHash: snap.payout?.txHash ?? null,
    signing,
  });

  useEffect(() => {
    if (mode !== "run" || fundCovers !== true || !rail.readyToSign || started.current) return;
    started.current = true;
    setSigning(true);
    void (async () => {
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/payout`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "pay" }),
        });
        const data = (await res.json()) as {
          error?: string;
          payout?: MockPayout | null;
          task?: MockTask;
        };
        if (!res.ok) return;
        setSnap((prev) => ({
          ...prev,
          payout: data.payout ?? prev.payout,
          task: data.task ?? prev.task,
        }));
        onPayoutRef.current?.(data.payout ?? null, data.task ?? null);
      } catch {
        /* Pay bounty on the desk remains the retry */
      } finally {
        setSigning(false);
      }
    })();
  }, [mode, rail.readyToSign, taskId, fundCovers]);

  return null;
}
