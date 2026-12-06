"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { SubmissionStatusPill, TaskStatusBadge, type SubmissionStatus } from "@/components/ui/status-badge";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import {
  MOCK_ORGANISER,
  mockEns,
  mockProofs,
  suggestGithubFixtureForTask,
  type MockTask,
  type TaskStatus,
} from "@/lib/mock/data";
import { getSessionTask, useMockSession } from "@/lib/mock/session-store";
import { buildSignedGithubReceipt } from "@/lib/mock/verify-proof";

type GithubStep = 1 | 2 | 3;
type CheckInStep = 1 | 2;

interface SubmissionRow {
  id: string;
  at: string;
  status: SubmissionStatus;
  signature: string;
}

/**
 * Maps task status onto the submission pill.
 */
function submissionStatusFor(status: TaskStatus): SubmissionStatus {
  switch (status) {
    case "paid":
      return "approved";
    case "rejected":
    case "blocked":
      return "rejected";
    case "open":
    case "submitted":
    case "reviewing":
      return "pending";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

/**
 * Seeds submission rows from mock proofs for this task.
 */
function seedSubmissions(task: MockTask): SubmissionRow[] {
  const proof = mockProofs[task.id];
  if (!proof) return [];
  return [
    {
      id: proof.taskId,
      at: proof.submittedAt,
      status: submissionStatusFor(task.status),
      signature: proof.receipt?.signature ?? proof.payload ?? "",
    },
  ];
}

/**
 * Dedicated worker submit page: checklist | multi-step sign proof receipt.
 * Prefers live Postgres task, then session/mock.
 */
export default function WorkerSubmitTaskPage() {
  const params = useParams<{ id: string }>();
  const session = useMockSession();
  const [liveTask, setLiveTask] = useState<MockTask | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(params.id)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { task?: MockTask };
          if (!cancelled && data.task) {
            setLiveTask(data.task);
            setLoading(false);
            return;
          }
        }
      } catch {
        // fall through
      }
      if (!cancelled) {
        setLiveTask(null);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  const task =
    liveTask ??
    getSessionTask(params.id) ??
    session.tasks.find((t) => t.id === params.id);

  if (loading && !task) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-8" aria-busy="true" aria-label="Loading submission">
        <Skeleton className="h-6 w-40" />
        <CardSkeleton />
        <CardSkeleton compact />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-8">
        <p>Task not found.</p>
        <Link href="/worker/submit" className="text-ink underline dark:text-white">
          Back to Submit
        </Link>
      </div>
    );
  }

  if (task.proofType === "signed_check_in") {
    return <CheckInSubmitLayout task={task} />;
  }

  return <GithubSubmitLayout task={task} />;
}

/**
 * Two-column GitHub submit: checklist left, multi-step receipt form right.
 */
function GithubSubmitLayout(props: { task: MockTask }) {
  const { task } = props;
  const suggestion = useMemo(() => suggestGithubFixtureForTask(task), [task]);
  const [step, setStep] = useState<GithubStep>(1);
  const [prNumber, setPrNumber] = useState(
    String(task.agentPrNumber ?? suggestion?.prNumber ?? ""),
  );
  const [mergeCommitSha, setMergeCommitSha] = useState(
    task.agentMergeSha ?? suggestion?.mergeCommitSha ?? "",
  );
  const [rows, setRows] = useState<SubmissionRow[]>(() => seedSubmissions(task));
  const [done, setDone] = useState(
    () =>
      (task.agentPhase === "proof_submitted" || task.agentPhase === "paid") &&
      seedSubmissions(task).length > 0,
  );
  const { toasts, notify } = useToasts();
  const locked = task.agentPhase === "paid" || done;

  /**
   * Validates step 2 fields before review.
   */
  function goToReview() {
    const n = Number(prNumber);
    if (!Number.isInteger(n) || n < 1) {
      notify("error", "PR number must be a positive integer.");
      return;
    }
    if (!/^[0-9a-f]{40}$/i.test(mergeCommitSha.trim())) {
      notify("error", "Merge commit SHA must be 40 hex characters.");
      return;
    }
    setStep(3);
  }

  /**
   * Builds a signed receipt, runs hard-fact verify (fixture or live), records pending row.
   */
  async function signReceipt() {
    try {
      const n = Number(prNumber);
      const signedAt = new Date().toISOString();
      const receipt = buildSignedGithubReceipt(task, {
        prNumber: n,
        mergeCommitSha: mergeCommitSha.trim().toLowerCase(),
        signedAt,
      });

      const verifyRes = await fetch("/api/github/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receipt,
          task: {
            id: task.id,
            repo: task.repo,
            issue: task.issue,
            workerEns: task.workerEns,
            status: task.status,
          },
        }),
      });
      const verifyJson = (await verifyRes.json()) as {
        allHardFactsPass?: boolean;
        source?: string;
        error?: string;
        hardFacts?: { label: string; ok: boolean }[];
      };

      if (!verifyRes.ok) {
        notify("error", verifyJson.error ?? "Hard-fact verify failed");
        return;
      }

      const proofRes = await fetch("/api/proofs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: task.id,
          proofType: "github_security_pr",
          receipt,
        }),
      });
      const proofJson = (await proofRes.json()) as {
        error?: string;
        allHardFactsPass?: boolean;
        hardFacts?: { label: string; ok: boolean }[];
      };
      if (!proofRes.ok) {
        notify("error", proofJson.error ?? "Failed to store live proof");
        return;
      }

      setRows((list) => [
        ...list,
        {
          id: `${task.id}-${signedAt}`,
          at: signedAt,
          status: "pending",
          signature: receipt.signature,
        },
      ]);
      setDone(true);
      const failed = (proofJson.hardFacts ?? verifyJson.hardFacts ?? [])
        .filter((f) => !f.ok)
        .map((f) => f.label);
      if (proofJson.allHardFactsPass ?? verifyJson.allHardFactsPass) {
        notify(
          "success",
          `Live proof stored · hard facts pass (${verifyJson.source ?? "live"}). Pending review.`,
        );
      } else {
        notify(
          "success",
          `Live proof stored · hard facts held: ${failed.join(", ") || "check gate"} (${verifyJson.source ?? "live"}).`,
        );
      }
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Sign failed");
    }
  }

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <SubmitHeader task={task} />

      <div data-enter className="grid gap-4 lg:grid-cols-2">
        <ChecklistColumn task={task} />

        <section className="surface flex flex-col gap-5 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold">Sign proof receipt</h2>
            <p className="mt-1 text-sm text-ink-mute">
              Multi-step claim. A URL alone is not proof.
            </p>
          </div>

          <StepRail
            steps={[
              { n: 1, label: "Bound fields" },
              { n: 2, label: "PR + SHA" },
              { n: 3, label: "Sign" },
            ]}
            current={step}
          />

          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <ReadOnlyField label="Task ID" value={task.id} />
                <ReadOnlyField label="Worker ENS" value={task.workerEns ?? "—"} />
                <ReadOnlyField label="Repo" value={task.repo ?? ""} />
                <ReadOnlyField label="Issue" value={task.issue ?? ""} />
              </div>
              <Pressable
                type="button"
                className="btn-primary w-full"
                onClick={() => setStep(2)}
                disabled={locked && rows.length > 0}
              >
                Continue
              </Pressable>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
                  PR number
                </span>
                <input
                  required
                  inputMode="numeric"
                  value={prNumber}
                  onChange={(e) => setPrNumber(e.target.value)}
                  disabled={locked}
                  className="input-field focus-ring font-mono"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
                  Merge commit SHA
                </span>
                <input
                  required
                  value={mergeCommitSha}
                  onChange={(e) => setMergeCommitSha(e.target.value)}
                  disabled={locked}
                  className="input-field focus-ring font-mono"
                />
              </label>
              <div className="flex gap-2">
                <Pressable
                  type="button"
                  className="btn-ghost flex-1"
                  onClick={() => setStep(1)}
                >
                  Back
                </Pressable>
                <Pressable
                  type="button"
                  className="btn-primary flex-1"
                  onClick={goToReview}
                  disabled={locked}
                >
                  Review
                </Pressable>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <pre className="overflow-x-auto border border-mist-line bg-mist-inset p-3 font-mono text-[11px] text-ink dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                {JSON.stringify(
                  {
                    repo: task.repo,
                    prNumber: Number(prNumber),
                    mergeCommitSha: mergeCommitSha.trim().toLowerCase(),
                    issue: task.issue,
                    workerEns: task.workerEns,
                    taskId: task.id,
                  },
                  null,
                  2,
                )}
              </pre>
              <div className="flex gap-2">
                <Pressable
                  type="button"
                  className="btn-ghost flex-1"
                  onClick={() => setStep(2)}
                  disabled={done}
                >
                  Back
                </Pressable>
                <Pressable
                  type="button"
                  className="btn-primary flex-1"
                  onClick={() => void signReceipt()}
                  disabled={done || locked}
                >
                  {done ? "Signed" : "Sign & submit"}
                </Pressable>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <SubmissionsTable rows={rows} />
    </PageEnter>
  );
}

/**
 * Two-column check-in submit (thin volunteer path).
 */
function CheckInSubmitLayout(props: { task: MockTask }) {
  const { task } = props;
  const [step, setStep] = useState<CheckInStep>(1);
  const [checkInPayload, setCheckInPayload] = useState("");
  const [rows, setRows] = useState<SubmissionRow[]>(() => seedSubmissions(task));
  const { toasts, notify } = useToasts();

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <SubmitHeader task={task} />

      <div data-enter className="grid gap-4 lg:grid-cols-2">
        <ChecklistColumn task={task} />

        <section className="surface flex flex-col gap-5 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold">Sign check-in proof</h2>
            <p className="mt-1 text-sm text-ink-mute">
              Desk lead EIP-712 payload — paste, then confirm.
            </p>
          </div>

          <StepRail
            steps={[
              { n: 1, label: "Paste payload" },
              { n: 2, label: "Confirm" },
            ]}
            current={step}
          />

          {step === 1 ? (
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
                  Signed check-in payload
                </span>
                <input
                  required
                  value={checkInPayload}
                  onChange={(e) => setCheckInPayload(e.target.value)}
                  placeholder="eip712:checkin:desk-amaka-0912"
                  className="input-field focus-ring font-mono"
                />
              </label>
              <Pressable
                type="button"
                className="btn-primary w-full"
                onClick={() => {
                  if (!checkInPayload.trim()) {
                    notify("error", "Paste the signed check-in payload before continuing.");
                    return;
                  }
                  setStep(2);
                }}
              >
                Continue
              </Pressable>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <ReadOnlyField label="Payload" value={checkInPayload.trim()} />
              <div className="flex gap-2">
                <Pressable
                  type="button"
                  className="btn-ghost flex-1"
                  onClick={() => setStep(1)}
                >
                  Back
                </Pressable>
                <Pressable
                  type="button"
                  className="btn-primary flex-1"
                  onClick={() => {
                    const payload = checkInPayload.trim();
                    setRows((list) => [
                      ...list,
                      {
                        id: `chk-${Date.now()}`,
                        at: new Date().toISOString(),
                        status: "pending",
                        signature: payload,
                      },
                    ]);
                    notify("success", "Check-in signed. It is pending review.");
                  }}
                >
                  Submit (mock)
                </Pressable>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <SubmissionsTable rows={rows} />
    </PageEnter>
  );
}

/**
 * Title row with back links for the submit desk.
 */
function SubmitHeader(props: { task: MockTask }) {
  const { task } = props;
  return (
    <div data-enter>
      <div className="flex flex-wrap gap-3 text-sm font-medium">
        <Link href="/worker/submit" className="text-ink hover:underline dark:text-white">
          ← Submit
        </Link>
        <Link
          href={`/worker/tasks/${task.id}`}
          className="text-ink-mute hover:underline dark:text-slate-400"
        >
          Agent pipeline
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight dark:text-white">
          {task.title}
        </h1>
        <TaskStatusBadge status={task.status} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip tone="info">Bounty ${task.bountyUsd}</Chip>
        <Chip tone="neutral">{task.proofType.replace(/_/g, " ")}</Chip>
        {task.repo ? (
          <Chip tone="info">
            {task.repo}
            {task.issue ? ` · ${task.issue}` : ""}
          </Chip>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Left column: task checklist the AI / organiser will judge.
 */
function ChecklistColumn(props: { task: MockTask }) {
  return (
    <section className="surface p-6">
      <h2 className="font-display text-lg font-semibold">Checklist</h2>
      <p className="mt-1 text-sm text-ink-mute">
        Proof-verifier scores these after hard facts (including merge SHA) pass.
      </p>
      <ul className="mt-4 space-y-2 text-sm text-ink-mute dark:text-slate-300">
        {props.task.checklist.map((item, index) => (
          <li
            key={item}
            className="flex gap-3 border border-mist-line px-3 py-2 dark:border-white/10"
          >
            <span className="font-mono text-[11px] text-ink-faint">{index + 1}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Horizontal step indicator for the receipt wizard.
 */
function StepRail(props: {
  steps: { n: number; label: string }[];
  current: number;
}) {
  return (
    <ol className="flex flex-wrap gap-2">
      {props.steps.map((s) => {
        const active = s.n === props.current;
        const done = s.n < props.current;
        return (
          <li key={s.n}>
            <Chip tone={active ? "info" : done ? "neutral" : "neutral"}>
              {s.n}. {s.label}
            </Chip>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Non-editable field bound from the assigned task / form state.
 */
function ReadOnlyField(props: { label: string; value: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
        {props.label}
      </span>
      <input
        readOnly
        value={props.value}
        className="input-field focus-ring font-mono opacity-90"
      />
    </label>
  );
}

/**
 * Payout subagent the organiser assigned for this desk.
 */
function organiserSubagent(): { name: string; ens: string; by: string } {
  const agent = mockEns.find((row) => row.name === "payout.volpay.eth");
  return {
    name: agent?.displayName ?? "Payout agent",
    ens: agent?.name ?? "payout.volpay.eth",
    by: `${MOCK_ORGANISER.name} · ${MOCK_ORGANISER.ens}`,
  };
}

/**
 * Calendar date for a submission timestamp.
 */
function formatSubmissionDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/**
 * Clock time for a submission timestamp.
 */
function formatSubmissionTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/**
 * Submissions table under the two-column form.
 */
function SubmissionsTable(props: { rows: SubmissionRow[] }) {
  const agent = organiserSubagent();
  return (
    <section data-enter className="space-y-3">
      <h2 className="font-display text-lg font-semibold">Submissions</h2>
      <DataTableShell>
        <thead>
          <tr>
            <Th>Date</Th>
            <Th>Time</Th>
            <Th>Agent</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {props.rows.length === 0 ? (
            <Tr>
              <Td colSpan={4}>No submission yet.</Td>
            </Tr>
          ) : (
            props.rows.map((row) => (
              <Tr key={row.id}>
                <Td>{formatSubmissionDate(row.at)}</Td>
                <Td>{formatSubmissionTime(row.at)}</Td>
                <Td>
                  <p className="font-medium">{agent.name}</p>
                  <p className="font-mono text-[12px] text-ink-mute">{agent.ens}</p>
                  <p className="text-[12px] text-ink-faint">by {agent.by}</p>
                </Td>
                <Td>
                  <SubmissionStatusPill status={row.status} />
                  {row.signature ? (
                    <p
                      className="mt-1 max-w-[14rem] truncate font-mono text-[11px] text-ink-faint"
                      title={row.signature}
                    >
                      {row.signature}
                    </p>
                  ) : null}
                </Td>
              </Tr>
            ))
          )}
        </tbody>
      </DataTableShell>
    </section>
  );
}
