"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { TaskStatusBadge } from "@/components/ui/status-badge";
import { type AgentWorkPhase, type MockTask } from "@/lib/mock/data";

/**
 * Label for whether a task is ready to open the submit flow.
 * Inputs: task. Output: short CTA hint.
 */
function submitHint(task: MockTask): string {
  if (task.proofType === "signed_check_in") {
    return task.status === "paid" ? "View check-in" : "Sign check-in";
  }
  const phase = task.agentPhase ?? "awaiting_start";
  switch (phase) {
    case "awaiting_start":
    case "agent_working":
      return "Finish agent work first";
    case "pr_ready":
      return "Sign proof receipt";
    case "proof_submitted":
      return "View submission";
    case "paid":
      return "Paid — view receipt";
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}

/**
 * Whether the dedicated submit page is the right next step.
 * Inputs: task. Output: true when worker should open /worker/submit/[id].
 */
function canOpenSubmit(task: MockTask): boolean {
  if (task.proofType === "signed_check_in") return true;
  const phase = task.agentPhase ?? "awaiting_start";
  return (
    phase === "pr_ready" ||
    phase === "proof_submitted" ||
    phase === "paid"
  );
}

/**
 * Worker Submit hub — pick an assigned bounty to open the dedicated proof page.
 */
export default function WorkerSubmitIndexPage() {
  const [tasks, setTasks] = useState<MockTask[]>([]);
  const [source, setSource] = useState<"live" | "empty">("empty");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/workers/me", { cache: "no-store" });
        const data = (await res.json()) as {
          connected?: boolean;
          tasks?: MockTask[];
        };
        if (cancelled) return;
        if (res.ok && data.connected) {
          setTasks(data.tasks ?? []);
          setSource("live");
          return;
        }
        const all = await fetch("/api/tasks", { cache: "no-store" });
        const allData = (await all.json()) as { tasks?: MockTask[] };
        if (!cancelled && all.ok) {
          setTasks(allData.tasks ?? []);
          setSource("live");
        }
      } catch {
        if (!cancelled) setTasks([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = tasks.filter(canOpenSubmit);
  const waiting = tasks.filter((t) => !canOpenSubmit(t));

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Proof desk"
        title="Submit"
        description={`Checklist + signed receipt (${source}). A PR URL alone is not proof.`}
      />

      <section data-enter className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Ready to sign</h2>
        {ready.length === 0 ? (
          <p className="surface px-4 py-5 text-sm text-ink-mute">
            No bounty is ready. Finish agent work on a task, then return here.
          </p>
        ) : (
          <ul className="space-y-2">
            {ready.map((task) => (
              <SubmitRow key={task.id} task={task} />
            ))}
          </ul>
        )}
      </section>

      {waiting.length > 0 ? (
        <section data-enter className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Still in pipeline</h2>
          <ul className="space-y-2">
            {waiting.map((task) => (
              <li
                key={task.id}
                className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-ink dark:text-white">{task.title}</p>
                  <p className="mt-1 text-[12px] text-ink-mute">{submitHint(task)}</p>
                </div>
                <Link
                  href={`/worker/tasks/${task.id}`}
                  className="text-[12px] font-semibold text-sky-deep dark:text-sky-soft"
                >
                  Open bounty →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PageEnter>
  );
}

/**
 * One assigned task row linking into the dedicated submit page.
 */
function SubmitRow(props: { task: MockTask }) {
  const { task } = props;
  const phase = task.agentPhase as AgentWorkPhase | undefined;
  return (
    <li className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-ink dark:text-white">{task.title}</p>
          <TaskStatusBadge status={task.status} />
          <Chip tone="neutral">{task.proofType.replace(/_/g, " ")}</Chip>
          {phase ? <Chip tone="info">{phase.replace(/_/g, " ")}</Chip> : null}
        </div>
        <p className="font-mono text-[12px] text-ink-faint">
          {task.id}
          {task.repo ? ` · ${task.repo}` : ""}
          {task.issue ? ` · ${task.issue}` : ""}
        </p>
      </div>
      <Link href={`/worker/submit/${task.id}`} className="btn-primary shrink-0 px-4 py-2 text-[13px]">
        {submitHint(task)}
      </Link>
    </li>
  );
}
