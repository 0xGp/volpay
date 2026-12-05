"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Chip } from "@/components/ui/chip";
import { TaskStatusBadge } from "@/components/ui/status-badge";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { type AgentWorkPhase, type MockTask } from "@/lib/mock/data";
import { getSessionTask, useMockSession } from "@/lib/mock/session-store";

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
      return "pr_ready";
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
 * Worker task detail — agent pipeline only. Proof submit lives at /worker/submit/[id].
 */
export default function WorkerTaskDetailPage() {
  const params = useParams<{ id: string }>();
  const session = useMockSession();
  const task = useMemo(
    () => getSessionTask(params.id) ?? session.tasks.find((t) => t.id === params.id),
    [params.id, session.tasks],
  );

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

/**
 * Thin volunteer path — checklist preview + link to dedicated submit page.
 */
function CheckInTaskView(props: { task: MockTask }) {
  const { task } = props;
  return (
    <PageEnter className="space-y-6">
      <TaskHeader task={task} />
      <ChecklistPreview task={task} />
      <section data-enter className="surface space-y-3 p-6">
        <h2 className="font-display text-lg font-semibold">Submit check-in</h2>
        <p className="text-sm text-ink-mute">
          Sign the desk-lead EIP-712 payload on the dedicated Submit page (checklist + form).
        </p>
        <Link href={`/worker/submit/${task.id}`} className="btn-primary inline-flex px-4 py-2">
          Open Submit
        </Link>
      </section>
    </PageEnter>
  );
}

/**
 * Core GitHub UX: start agent → work → create PR, then hand off to Submit.
 */
function GithubAgentTaskView(props: { task: MockTask }) {
  const { task } = props;
  const [phase, setPhase] = useState<AgentWorkPhase>(task.agentPhase ?? "awaiting_start");
  const [log, setLog] = useState<string[]>(() => seedLog(task.agentPhase ?? "awaiting_start"));
  const { toasts, notify } = useToasts();

  /**
   * Advances the mock agent one step and appends a status line.
   */
  function advanceAgent() {
    const next = nextPhase(phase);
    if (next === phase) {
      if (phase === "pr_ready") {
        notify("success", "PR ready — open Submit to sign the proof receipt.");
      }
      return;
    }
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
        `Agent opened PR #${task.agentPrNumber ?? "?"} with merge SHA ready.`,
      ]);
      notify("success", "PR ready. Open Submit to sign the structured receipt.");
    }
    if (next === "paid") {
      notify("success", "Payout recorded for this bounty.");
    }
  }

  const showSubmitCta =
    phase === "pr_ready" || phase === "proof_submitted" || phase === "paid";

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
        {phase === "proof_submitted" ? (
          <Pressable type="button" className="btn-primary mt-4" onClick={advanceAgent}>
            Mark paid (mock)
          </Pressable>
        ) : null}
      </section>

      <ChecklistPreview task={task} />

      {showSubmitCta ? (
        <section data-enter className="surface space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold">Sign proof receipt</h2>
          <p className="text-sm text-ink-mute">
            Checklist and multi-step signed receipt live on the Submit desk — not on this page.
          </p>
          <Link href={`/worker/submit/${task.id}`} className="btn-primary inline-flex px-4 py-2">
            Open Submit
          </Link>
        </section>
      ) : null}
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
 * Compact checklist preview; full interactive submit is on /worker/submit/[id].
 */
function ChecklistPreview(props: { task: MockTask }) {
  return (
    <div data-enter className="surface p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">Checklist</h2>
        <Link
          href={`/worker/submit/${props.task.id}`}
          className="text-[12px] font-semibold text-sky-deep dark:text-sky-soft"
        >
          Submit with checklist →
        </Link>
      </div>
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
      return ["Agent finished — open Submit to sign PR + merge SHA."];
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
