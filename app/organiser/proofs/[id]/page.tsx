"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Check,
  CircleAlert,
  FileSignature,
  GitPullRequest,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PayoutBadgePill, TaskStatusBadge, VerdictBadge } from "@/components/ui/status-badge";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import {
  getEnsProfile,
  getTask,
  mockProofs,
  profileLabelForEns,
  type AiVerdict,
  type MockPayout,
  type MockProof,
  type MockTask,
} from "@/lib/mock/data";
import type { PullLife } from "@/lib/github/pull-life";
import { reviewMergeSha } from "@/lib/payouts/decide";
import {
  verifyGithubProof,
  type HardFactResult,
} from "@/lib/mock/verify-proof";

/**
 * Builds the organiser “validation debate” gate from hard facts + AI.
 */
function debateGate(
  hardFacts: HardFactResult[],
  aiVerdict: AiVerdict,
): { passed: boolean; summary: string } {
  const factsOk = hardFacts.every((f) => f.ok);
  if (!factsOk) {
    return { passed: false, summary: "Hard facts failed — no payout." };
  }
  switch (aiVerdict) {
    case "pass":
      return {
        passed: true,
        summary: "Hard facts + AI pass — eligible for auto-pay if listed.",
      };
    case "fail":
      return {
        passed: false,
        summary: "AI failed the checklist — no payout.",
      };
    case "unsure":
      return {
        passed: false,
        summary: "AI unsure — payout waits for a merged pull request.",
      };
    default: {
      const _exhaustive: never = aiVerdict;
      return _exhaustive;
    }
  }
}

/**
 * Pass / fail icon for a hard-fact row.
 */
function FactIcon({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#DCFCE7] text-[#15803D]">
      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
    </span>
  ) : (
    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#FCE8E6] text-[#C5221F]">
      <X className="h-3.5 w-3.5" strokeWidth={2.5} />
    </span>
  );
}

/**
 * Proof review desk — loads live task + proof from Postgres when available.
 */
export default function ProofReviewPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { toasts, notify } = useToasts();
  const [task, setTask] = useState<MockTask | null>(null);
  const [proof, setProof] = useState<MockProof | null>(null);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<"live" | "fixture" | "missing">("missing");
  const [pullLife, setPullLife] = useState<PullLife | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            task?: MockTask;
            proof?: MockProof | null;
            source?: string;
            pullLife?: PullLife | null;
          };
          if (!cancelled && data.task) {
            setTask(data.task);
            setProof(data.proof ?? mockProofs[id] ?? null);
            setPullLife(data.pullLife ?? null);
            setSource("live");
            setLoading(false);
            return;
          }
        }
      } catch {
        // fall through to fixture
      }
      if (cancelled) return;
      const fixtureProof = mockProofs[id] ?? null;
      const fixtureTask = getTask(id) ?? null;
      if (fixtureTask) {
        setTask(fixtureTask);
        setProof(fixtureProof);
        setSource("fixture");
      } else {
        setTask(null);
        setProof(null);
        setSource("missing");
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <PageEnter className="mx-auto max-w-3xl space-y-4 py-16">
        <div className="h-8 w-48 animate-pulse rounded bg-mist-inset" />
        <div className="h-40 animate-pulse rounded-card bg-mist-inset" />
      </PageEnter>
    );
  }

  if (!task) {
    return (
      <PageEnter className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <h1 className="font-display text-h1 font-semibold text-ink dark:text-white">
          Task not found
        </h1>
        <p className="text-body text-ink-mute">
          No live task <span className="font-mono text-ink">{id}</span>.
        </p>
        <Link href="/organiser" className="btn-primary inline-flex">
          Back to task board
        </Link>
      </PageEnter>
    );
  }

  if (!proof) {
    return (
      <AwaitingProof
        task={task}
        source={source}
        notify={notify}
        toasts={toasts}
        onUpdated={setTask}
        pullLife={pullLife}
      />
    );
  }

  return (
    <ProofReviewBody
      task={task}
      proof={proof}
      source={source}
      notify={notify}
      toasts={toasts}
      onUpdated={setTask}
      pullLife={pullLife}
    />
  );
}

/**
 * Merge commit the organiser reviews, from the receipt or the recorded PR.
 * Inputs: task and optional proof. Output: 40-char SHA or null. Errors: none.
 */
function mergeShaFor(task: MockTask, proof: MockProof | null): string | null {
  return reviewMergeSha({
    receiptMergeSha: proof?.receipt?.mergeCommitSha,
    recordedMergeSha: task.agentMergeSha,
  });
}

/**
 * Payout agent controls on the proof desk.
 * Shows the merge commit only when the pull request is merged, then requests the bounty.
 * Inputs: task, optional proof, live pull life, toast + task updater.
 * Output: hash or a closed-PR notice, and the pay button when a merge exists.
 * Errors: shown as toasts.
 */
function AgentPayPanel({
  task,
  proof,
  pullLife,
  notify,
  onUpdated,
}: {
  task: MockTask;
  proof: MockProof | null;
  pullLife: PullLife | null;
  notify: (tone: "success" | "error", message: string) => void;
  onUpdated: (task: MockTask) => void;
}) {
  const github = task.proofType === "github_security_pr";
  const prRejected =
    pullLife === "rejected" || (task.status === "rejected" && pullLife !== "merged");
  const storedSha = mergeShaFor(task, proof);
  const canPay =
    !github ||
    pullLife === "merged" ||
    (pullLife === null && Boolean(storedSha) && !prRejected);
  const mergeSha = prRejected || pullLife === "open" ? null : storedSha;
  const [payout, setPayout] = useState<MockPayout | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(task.id)}/payout`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { payout?: MockPayout | null };
        if (!cancelled) setPayout(data.payout ?? null);
      } catch {
        // The hash still renders when the payout row cannot be loaded.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [task.id]);

  /**
   * Asks the payout agent to request the bounty for a merged pull request.
   * Inputs: none. Output: none. Errors: toast.
   */
  async function pay(): Promise<void> {
    setBusy(true);
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(task.id)}/payout`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "pay" }),
      });
      const data = (await res.json()) as {
        error?: string;
        task?: MockTask;
        payout?: MockPayout | null;
        decision?: { reason?: string };
      };
      if (!res.ok) {
        notify("error", data.error ?? "Payout agent refused the request");
        return;
      }
      if (data.task) onUpdated(data.task);
      setPayout(data.payout ?? null);
      notify(
        data.payout?.badge === "blocked" ? "error" : "success",
        data.decision?.reason ?? data.payout?.reason ?? "Payout requested",
      );
    } catch {
      notify("error", "Payout agent could not be reached");
    } finally {
      setBusy(false);
    }
  }

  const factsOk = !proof || proof.hardFacts.every((fact) => fact.ok);
  const aiBlocks = proof?.aiVerdict === "fail";
  const requested = payout?.badge === "waiting" || payout?.badge === "allowed";
  const payDisabled =
    busy ||
    task.status === "paid" ||
    prRejected ||
    !canPay ||
    requested ||
    !factsOk ||
    aiBlocks ||
    (task.proofType === "github_security_pr" && !mergeSha);

  if (prRejected) {
    return (
      <div className="rounded-card border border-[#F6C8C3] bg-[#FFF1EF] px-4 py-3 text-[13px] text-[#C5221F]">
        This pull request was cancelled, deleted, or closed without a merge. There is no
        merge commit and no payment.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-card border border-mist-line bg-mist-inset/60 px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
          Merge commit
        </p>
        <p className="mt-1 break-all font-mono text-[13px] text-ink dark:text-white">
          {mergeSha ?? "No merge commit. No payment."}
        </p>
        <p className="mt-2 text-[12px] text-ink-mute">
          {task.agentPrNumber ? `PR #${task.agentPrNumber} · ` : ""}
          Bounty ${task.bountyUsd} · pay → {task.workerEns}
        </p>
      </div>

      {canPay && payout ? (
        <div className="space-y-2">
          <PayoutBadgePill badge={payout.badge} />
          {payout.reason ? (
            <p className="text-[13px] text-ink-mute dark:text-slate-300">{payout.reason}</p>
          ) : null}
        </div>
      ) : (
        <p className="text-[13px] text-ink-mute">
          {canPay
            ? "The payout agent requests this bounty from the Bloxchain account for the merge commit above. It is not marked paid until that transaction confirms."
            : "The payout agent pays only after GitHub reports a merge commit."}
        </p>
      )}

      {canPay ? (
        <Pressable
          type="button"
          className="btn-primary w-full"
          disabled={payDisabled}
          onClick={() => void pay()}
        >
          {payout?.badge === "waiting"
            ? "Payout requested"
            : payout?.badge === "blocked"
              ? "Payout blocked"
              : "Pay bounty"}
        </Pressable>
      ) : null}
    </div>
  );
}

/**
 * Open / assigned task with no receipt yet.
 */
function AwaitingProof({
  task,
  source,
  notify,
  toasts,
  onUpdated,
  pullLife,
}: {
  task: MockTask;
  source: string;
  notify: (tone: "success" | "error", message: string) => void;
  toasts: ReturnType<typeof useToasts>["toasts"];
  onUpdated: (task: MockTask) => void;
  pullLife: PullLife | null;
}) {
  const profile = getEnsProfile(task.workerEns);
  const githubLabel = profileLabelForEns(task.workerEns);
  const status = pullLife === "rejected" ? "rejected" : task.status;
  const hasPr = Boolean(task.agentPrNumber) || pullLife !== null;

  return (
    <PageEnter className="mx-auto max-w-3xl space-y-6">
      <ToastViewport toasts={toasts} />
      <div data-enter>
        <Link
          href="/organiser"
          className="text-body font-medium text-ink hover:underline dark:text-white"
        >
          ← Task board
        </Link>
        <h1 className="mt-3 font-display text-h1 font-semibold text-ink dark:text-white">
          Proof review
        </h1>
        <p className="mt-2 text-body text-ink-mute dark:text-slate-400">{task.title}</p>
        <p className="mt-1 font-mono text-[11px] text-ink-faint">
          {task.id} · {source}
        </p>
      </div>

      <section data-enter className="surface space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar
              src={profile?.avatar}
              name={githubLabel}
              size="lg"
              alt={`${githubLabel} avatar`}
            />
            <div>
              <p className="text-[15px] font-semibold text-ink dark:text-white">
                {githubLabel}
              </p>
              <p className="mt-0.5 font-mono text-[12px] text-ink-faint">
                pay → {task.workerEns}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <TaskStatusBadge status={status} />
            <Chip tone="neutral">${task.bountyUsd}</Chip>
          </div>
        </div>

        {hasPr ? (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Recorded pull request
              </h2>
              <p className="mt-1 text-[13px] text-ink-mute">
                {task.repo ? `${task.repo}` : "GitHub"}
                {task.issue ? ` ${task.issue}` : ""}. The merge commit appears only after GitHub
                reports the pull request merged. A cancelled, deleted, or closed pull request
                has no payment.
              </p>
            </div>
            <AgentPayPanel
              task={task}
              proof={null}
              pullLife={pullLife}
              notify={notify}
              onUpdated={onUpdated}
            />
          </div>
        ) : (
          <div className="rounded-card border border-dashed border-mist-line bg-mist-inset/50 px-5 py-10 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm">
              <FileSignature className="h-5 w-5 text-sky" strokeWidth={1.75} />
            </span>
            <h2 className="mt-4 font-display text-title font-semibold text-ink dark:text-white">
              Awaiting signed proof
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] text-ink-mute">
              Live assignment is waiting for a merged pull request. The merge commit hash
              shows here once the worker records the PR number.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 font-mono text-[12px] text-ink-faint">
              {task.repo ? <span>{task.repo}</span> : null}
              {task.issue ? <span>· {task.issue}</span> : null}
            </div>
          </div>
        )}
      </section>
    </PageEnter>
  );
}

/**
 * Full review layout once a proof exists.
 */
function ProofReviewBody({
  task,
  proof,
  source,
  notify,
  toasts,
  onUpdated,
  pullLife,
}: {
  task: MockTask;
  proof: MockProof;
  source: string;
  notify: (tone: "success" | "error", message: string) => void;
  toasts: ReturnType<typeof useToasts>["toasts"];
  onUpdated: (task: MockTask) => void;
  pullLife: PullLife | null;
}) {
  const isGithub = task.proofType === "github_security_pr";
  const profile = getEnsProfile(task.workerEns);
  const githubLabel = profileLabelForEns(task.workerEns);

  let signatureOk: boolean | null = null;
  let hardFacts: HardFactResult[] = proof.hardFacts;

  if (isGithub && proof.receipt) {
    const live = verifyGithubProof(proof.receipt, task);
    signatureOk = live.signatureOk;
    if (source !== "live") {
      hardFacts = live.hardFacts;
    }
  }

  const gate = debateGate(hardFacts, proof.aiVerdict);
  const factsOk = hardFacts.every((f) => f.ok);

  switch (task.proofType) {
    case "github_security_pr":
    case "signed_check_in":
      break;
    default: {
      const _exhaustive: never = task.proofType;
      throw new Error(`Unhandled proof type: ${String(_exhaustive)}`);
    }
  }

  const receiptRows =
    isGithub && proof.receipt
      ? [
          { label: "Repo", value: proof.receipt.repo },
          { label: "PR", value: `#${proof.receipt.prNumber}` },
          { label: "Issue", value: proof.receipt.issue },
          { label: "Merge SHA", value: proof.receipt.mergeCommitSha },
          { label: "Worker ENS", value: proof.receipt.workerEns },
          { label: "Task", value: proof.receipt.taskId },
          {
            label: "Signed at",
            value: new Date(proof.receipt.signedAt).toLocaleString(),
          },
        ]
      : [];

  return (
    <PageEnter className="mx-auto max-w-5xl space-y-6">
      <ToastViewport toasts={toasts} />

      <header data-enter className="space-y-4">
        <Link
          href="/organiser"
          className="text-body font-medium text-ink hover:underline dark:text-white"
        >
          ← Task board
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-h1 font-semibold tracking-tight text-ink dark:text-white">
              Proof review
            </h1>
            <p className="mt-2 max-w-2xl text-body text-ink-mute dark:text-slate-400">
              {task.title}
            </p>
          </div>
          <p className="font-mono text-[12px] text-ink-faint">
            {task.id} · {source}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-card border border-mist-line bg-white-100 px-4 py-3 shadow-sm dark:bg-white-100">
          <Avatar
            src={profile?.avatar}
            name={githubLabel}
            size="md"
            alt={`${githubLabel} avatar`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink dark:text-white">
              {githubLabel}
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px] text-ink-faint">
              pay → {task.workerEns}
              {profile?.personalEns ? ` · personal ${profile.personalEns}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <TaskStatusBadge status={pullLife === "rejected" ? "rejected" : task.status} />
            <VerdictBadge verdict={proof.aiVerdict} />
            <Chip tone={gate.passed ? "success" : "danger"}>
              Gate {gate.passed ? "passed" : "held"}
            </Chip>
            {signatureOk !== null ? (
              <Chip tone={signatureOk ? "info" : "danger"}>
                Signature {signatureOk ? "valid" : "invalid"}
              </Chip>
            ) : null}
            <Chip tone="neutral">${task.bountyUsd}</Chip>
          </div>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <div className="space-y-5">
          <section data-enter className="surface overflow-hidden">
            <div className="flex items-center gap-3 border-b border-mist-line px-5 py-4">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-mist-inset text-ink">
                {isGithub ? (
                  <GitPullRequest className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <FileSignature className="h-4 w-4" strokeWidth={1.75} />
                )}
              </span>
              <div>
                <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                  {isGithub ? "Signed GitHub proof receipt" : "Submitted check-in proof"}
                </h2>
                <p className="text-[12px] text-ink-mute">
                  Submitted {new Date(proof.submittedAt).toLocaleString()}
                </p>
              </div>
            </div>

            {isGithub && proof.receipt ? (
              <dl className="divide-y divide-mist-line">
                {receiptRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid gap-1 px-5 py-3 sm:grid-cols-[7.5rem_1fr] sm:items-baseline"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                      {row.label}
                    </dt>
                    <dd className="break-all font-mono text-[12px] text-ink dark:text-white">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="px-5 py-4 font-mono text-[12px] text-ink">
                {proof.payload}
              </div>
            )}

            {isGithub && proof.receipt ? (
              <div className="border-t border-mist-line px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                      Signature
                    </p>
                    <p className="mt-1 break-all font-mono text-[11px] text-ink-mute">
                      {proof.receipt.signature}
                    </p>
                  </div>
                  <Chip tone={signatureOk ? "success" : "danger"}>
                    {signatureOk ? "Valid" : "Invalid"}
                  </Chip>
                </div>
              </div>
            ) : null}
          </section>

          <section data-enter className="surface p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sky" strokeWidth={1.75} />
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Hard facts
              </h2>
            </div>
            <p className="mt-1 text-[12px] text-ink-mute">
              Layer 1 — code checks on the signed receipt (live GitHub when token set).
            </p>
            <ul className="mt-4 space-y-2">
              {hardFacts.map((fact) => (
                <li
                  key={fact.label}
                  className="flex items-center gap-3 rounded-card border border-mist-line bg-white-100 px-3 py-2.5 dark:bg-white-100"
                >
                  <FactIcon ok={fact.ok} />
                  <span className="flex-1 text-[13px] text-ink dark:text-white">
                    {fact.label}
                  </span>
                  <span
                    className={`text-[12px] font-semibold ${
                      fact.ok ? "text-[#15803D]" : "text-[#C5221F]"
                    }`}
                  >
                    {fact.ok ? "Pass" : "Fail"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section data-enter className="surface p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Scale className="h-4 w-4 text-sky" strokeWidth={1.75} />
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                AI checklist
              </h2>
              <VerdictBadge verdict={proof.aiVerdict} />
            </div>
            <ul className="mt-4 space-y-2">
              {proof.aiReasons.map((reason) => (
                <li
                  key={reason}
                  className="rounded-card border border-mist-line bg-white-100 px-3 py-2.5 text-[13px] text-ink-mute dark:bg-white-100 dark:text-slate-300"
                >
                  {reason}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside data-enter className="surface sticky top-6 space-y-5 p-5 lg:self-start">
          <div>
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Did it pass the check?
            </h2>
            <p
              className={`mt-3 flex gap-2 rounded-card border px-3 py-3 text-[13px] ${
                gate.passed
                  ? "border-[#B7E8C6] bg-[#ECFDF5] text-[#15803D]"
                  : "border-[#F6C8C3] bg-[#FFF1EF] text-[#C5221F]"
              }`}
            >
              {gate.passed ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} />
              ) : (
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
              )}
              <span>{gate.summary}</span>
            </p>
          </div>

          <ol className="space-y-3">
            {[
              {
                n: "1",
                label: "Hard facts",
                detail: isGithub
                  ? "Signed receipt · merge SHA · bindings"
                  : "Check-in signature",
                ok: factsOk,
              },
              {
                n: "2",
                label: "AI checklist",
                detail: proof.aiVerdict,
                ok: proof.aiVerdict === "pass",
              },
              {
                n: "3",
                label: "ENSv2 payee",
                detail: task.workerEns,
                ok: true,
              },
              {
                n: "4",
                label: "Bloxchain",
                detail:
                  pullLife === "rejected"
                    ? "No merge commit. No payment."
                    : pullLife === "merged"
                      ? (mergeShaFor(task, proof) ?? "Allowlist pays or blocks")
                      : "Allowlist pays after a merge commit",
                ok: gate.passed,
              },
            ].map((step) => (
              <li key={step.n} className="flex gap-3">
                <span
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                    step.ok
                      ? "bg-[#DCFCE7] text-[#15803D]"
                      : "bg-mist-inset text-ink-mute"
                  }`}
                >
                  {step.n}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink dark:text-white">
                    {step.label}
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[11px] text-ink-faint">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="border-t border-mist-line pt-4">
            <AgentPayPanel
              task={task}
              proof={proof}
              pullLife={pullLife}
              notify={notify}
              onUpdated={onUpdated}
            />
          </div>
        </aside>
      </div>
    </PageEnter>
  );
}
