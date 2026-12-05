"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { SubmissionStatusPill, TaskStatusBadge, type SubmissionStatus } from "@/components/ui/status-badge";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import {
  MOCK_ORGANISER,
  getTask,
  mockEns,
  mockProofs,
  suggestGithubFixtureForTask,
  type AgentWorkPhase,
  type MockTask,
  type TaskStatus,
} from "@/lib/mock/data";
import { buildSignedGithubReceipt } from "@/lib/mock/verify-proof";

const steps: { id: AgentWorkPhase; label: string }[] = [
  { id: "awaiting_start", label: "1. Start agent" },
  { id: "agent_working", label: "2. Agent works" },
  { id: "pr_ready", label: "3. PR + SHA" },
  { id: "proof_submitted", label: "4. Proof signed" },
  { id: "paid", label: "5. Paid" },
];

/**
 * Advances mock agent phase one step for the GitHub UX demo.
 * @param phase - current phase
 * @returns next phase (or same if terminal)
 */
function nextPhase(phase: AgentWorkPhase): AgentWorkPhase {
  switch (phase) {
    case "awaiting_start":
      return "agent_working";
    case "agent_working":
      return "pr_ready";
    case "pr_ready":
      return "proof_submitted";
    case "proof_submitted":
      return "paid";
    case "paid":
      return "paid";
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}

/**
 * Worker task detail — GitHub agent pipeline + signed proof receipt.
 * Check-in path kept for thin volunteer demo tasks only.
 */
export default function WorkerTaskDetailPage() {
  const params = useParams<{ id: string }>();
  const task = useMemo(() => getTask(params.id), [params.id]);

  if (!task) {
    return (
      <div className="p-8">
        <p>Task not found.</p>
        <Link href="/worker" className="text-ink underline dark:text-white">
          Back
        </Link>
      </div>
    );
  }

  if (task.proofType === "signed_check_in") {
    return <CheckInTaskView task={task} />;
  }

  return <GithubAgentTaskView task={task} />;
}

interface SubmissionRow {
  id: string;
  at: string;
  status: SubmissionStatus;
  signature: string;
}

/**
 * Maps a task status onto the submission pill.
 * Inputs: task status. Output: pending, approved, or rejected.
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
 * One table row for a proof already stored in the mock desk.
 * Inputs: task. Output: zero or one row. Errors: none.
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
 * Payout subagent the organiser assigned for this desk.
 * Output: display name, ENS, and the organiser who named it.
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
 * Inputs: ISO string. Output: day month year.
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
 * Inputs: ISO string. Output: hours and minutes.
 */
function formatSubmissionTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/**
 * Submissions for this task: date, time, organiser subagent, status pill.
 * Inputs: rows. Output: a table, including an empty state.
 */
function SubmissionsTable(props: { rows: SubmissionRow[] }) {
  const agent = organiserSubagent();
  return (
    <section className="space-y-3">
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
                    <p className="mt-1 max-w-[14rem] truncate font-mono text-[11px] text-ink-faint" title={row.signature}>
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

/**
 * Thin volunteer check-in submit (SCOPE demo criterion — secondary path).
 */
function CheckInTaskView(props: { task: MockTask }) {
  const { task } = props;
  const [checkInPayload, setCheckInPayload] = useState("");
  const [rows, setRows] = useState<SubmissionRow[]>(() => seedSubmissions(task));
  const { toasts, notify } = useToasts();

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <TaskHeader task={task} />
      <ChecklistCard task={task} />
      <form
        data-enter
        className="surface space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const payload = checkInPayload.trim();
          if (!payload) {
            notify("error", "Paste the signed check-in payload before submitting.");
            return;
          }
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
        <h2 className="font-display text-lg font-semibold">Submit check-in proof</h2>
        <p className="text-sm text-ink-mute dark:text-slate-400">
          Desk lead signs an EIP-712 check-in code. Paste the signed payload below.
        </p>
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
        <Pressable type="submit" className="btn-primary w-full">
          Submit (mock)
        </Pressable>
      </form>
      <SubmissionsTable rows={rows} />
    </PageEnter>
  );
}

/**
 * Core GitHub UX: start agent → work → create PR → sign merge SHA receipt → pay.
 */
function GithubAgentTaskView(props: { task: MockTask }) {
  const { task } = props;
  const [phase, setPhase] = useState<AgentWorkPhase>(task.agentPhase ?? "awaiting_start");
  const [log, setLog] = useState<string[]>(() => seedLog(task.agentPhase ?? "awaiting_start"));
  const suggestion = useMemo(() => suggestGithubFixtureForTask(task), [task]);
  const [prNumber, setPrNumber] = useState(
    String(task.agentPrNumber ?? suggestion?.prNumber ?? ""),
  );
  const [mergeCommitSha, setMergeCommitSha] = useState(
    task.agentMergeSha ?? suggestion?.mergeCommitSha ?? "",
  );
  const [rows, setRows] = useState<SubmissionRow[]>(() => seedSubmissions(task));
  const { toasts, notify } = useToasts();

  /**
   * Advances the mock agent one step and appends a status line.
   */
  function advanceAgent() {
    const next = nextPhase(phase);
    if (next === phase) return;
    setPhase(next);
    if (next === "agent_working") {
      setLog((rows) => [
        ...rows,
        "Agent started on assigned issue — cloning repo, reproducing…",
      ]);
    }
    if (next === "pr_ready") {
      setLog((rows) => [
        ...rows,
        `Agent opened PR #${task.agentPrNumber ?? (prNumber || "?")} with merge SHA ready.`,
      ]);
      if (task.agentPrNumber) setPrNumber(String(task.agentPrNumber));
      if (task.agentMergeSha) setMergeCommitSha(task.agentMergeSha);
    }
    if (next === "paid") {
      setRows((list) =>
        list.map((row, index) =>
          index === list.length - 1 ? { ...row, status: "approved" } : row,
        ),
      );
      notify("success", "Payout recorded. This submission is approved.");
    }
  }

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <TaskHeader task={task} />

      <section data-enter className="surface p-4">
        <p className="label-caps">Agent pipeline</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {steps.map((step) => {
            const active = step.id === phase;
            const done = phaseOrder(step.id) < phaseOrder(phase);
            return (
              <Chip key={step.id} tone={active ? "info" : done ? "neutral" : "neutral"}>
                {step.label}
              </Chip>
            );
          })}
        </div>
        <ul className="mt-4 space-y-2 text-[12px] text-ink-mute">
          {log.map((line) => (
            <li key={line} className="border border-mist-line px-3 py-2 font-mono dark:border-white/10">
              {line}
            </li>
          ))}
        </ul>
        {phase === "awaiting_start" || phase === "agent_working" ? (
          <Pressable type="button" className="btn-primary mt-4" onClick={advanceAgent}>
            {phase === "awaiting_start" ? "Start agent work" : "Agent done — create PR"}
          </Pressable>
        ) : null}
      </section>

      <ChecklistCard task={task} />

      {(phase === "pr_ready" || phase === "proof_submitted" || phase === "paid") && (
        <form
          data-enter
          className="surface space-y-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              const n = Number(prNumber);
              if (!Number.isInteger(n) || n < 1) {
                notify("error", "PR number must be a positive integer.");
                return;
              }
              if (!/^[0-9a-f]{40}$/i.test(mergeCommitSha.trim())) {
                notify("error", "Merge commit SHA must be 40 hex characters.");
                return;
              }
              const signedAt = new Date().toISOString();
              const receipt = buildSignedGithubReceipt(task, {
                prNumber: n,
                mergeCommitSha: mergeCommitSha.trim().toLowerCase(),
                signedAt,
              });
              setRows((list) => [
                ...list,
                {
                  id: `${task.id}-${signedAt}`,
                  at: signedAt,
                  status: "pending",
                  signature: receipt.signature,
                },
              ]);
              setPhase("proof_submitted");
              setLog((entries) => [
                ...entries,
                `Signed proof receipt · PR #${n} · ${mergeCommitSha.slice(0, 8)}…`,
              ]);
              notify("success", "Receipt signed. The submission is pending review.");
            } catch (err) {
              notify("error", err instanceof Error ? err.message : "Sign failed");
            }
          }}
        >
          <h2 className="font-display text-lg font-semibold">Sign proof receipt</h2>
          <p className="text-sm text-ink-mute dark:text-slate-400">
            Agent finished — bind repo, issue, PR number, and merge SHA under your ENS signature.
            A URL alone is not proof.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <ReadOnlyField label="Task ID" value={task.id} />
            <ReadOnlyField label="Worker ENS" value={task.workerEns} />
            <ReadOnlyField label="Repo" value={task.repo ?? ""} />
            <ReadOnlyField label="Issue" value={task.issue ?? ""} />
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
              PR number
            </span>
            <input
              required
              inputMode="numeric"
              value={prNumber}
              onChange={(e) => setPrNumber(e.target.value)}
              disabled={phase === "paid"}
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
              disabled={phase === "paid"}
              className="input-field focus-ring font-mono"
            />
          </label>

          {phase === "pr_ready" ? (
            <Pressable type="submit" className="btn-primary w-full">
              Sign &amp; submit proof
            </Pressable>
          ) : null}
        </form>
      )}

      <SubmissionsTable rows={rows} />
    </PageEnter>
  );
}

/**
 * Shared task title / bounty / repo chips.
 */
function TaskHeader(props: { task: MockTask }) {
  const { task } = props;
  const isGithub = task.proofType === "github_security_pr";
  return (
    <div data-enter>
      <Link href="/worker" className="text-sm font-medium text-ink hover:underline dark:text-white">
        ← My bounties
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight dark:text-white">
          {task.title}
        </h1>
        <TaskStatusBadge status={task.status} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip tone="info">Bounty ${task.bountyUsd}</Chip>
        <Chip tone="neutral">{task.proofType.replace(/_/g, " ")}</Chip>
        {isGithub && task.repo ? (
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
 * Checklist block for a task.
 */
function ChecklistCard(props: { task: MockTask }) {
  return (
    <div data-enter className="surface p-6">
      <h2 className="font-display text-lg font-semibold">Checklist</h2>
      <ul className="mt-3 space-y-2 text-sm text-ink-mute dark:text-slate-300">
        {props.task.checklist.map((item) => (
          <li key={item} className="border border-mist-line px-3 py-2 dark:border-white/10">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Seeds agent activity log from the initial mock phase.
 * @param phase - starting phase
 */
function seedLog(phase: AgentWorkPhase): string[] {
  switch (phase) {
    case "awaiting_start":
      return ["Assigned — waiting for you to start the agent."];
    case "agent_working":
      return ["Agent is patching the issue…"];
    case "pr_ready":
      return ["Agent finished — PR + merge SHA ready to sign."];
    case "proof_submitted":
      return ["Proof receipt submitted — awaiting verify / pay."];
    case "paid":
      return ["Payout landed in agent wallet."];
    default: {
      const _exhaustive: never = phase;
      return [_exhaustive];
    }
  }
}

/**
 * Numeric order for pipeline chips.
 * @param phase - agent phase
 */
function phaseOrder(phase: AgentWorkPhase): number {
  switch (phase) {
    case "awaiting_start":
      return 0;
    case "agent_working":
      return 1;
    case "pr_ready":
      return 2;
    case "proof_submitted":
      return 3;
    case "paid":
      return 4;
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}

/**
 * Non-editable receipt field bound from the assigned task.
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
