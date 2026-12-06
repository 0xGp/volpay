"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { PayoutAgentRail } from "@/components/payout/payout-agent-rail";
import { Chip } from "@/components/ui/chip";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { TaskStatusBadge } from "@/components/ui/status-badge";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { githubIssueUrl, githubPullUrl } from "@/lib/github/urls";
import type { GithubPullSnapshot } from "@/lib/github/types";
import { type AgentWorkPhase, type MockTask } from "@/lib/mock/data";
import { getSessionTask, useMockSession } from "@/lib/mock/session-store";

const humanSteps: { id: AgentWorkPhase; label: string }[] = [
  { id: "awaiting_start", label: "1. Enter PR #" },
  { id: "agent_working", label: "2. Checking merge" },
  { id: "pr_ready", label: "3. Saved · submit" },
  { id: "proof_submitted", label: "4. Proof signed" },
  { id: "paid", label: "5. Paid" },
];

/**
 * Worker task detail — human PR pipeline. Proof submit lives at /worker/submit/[id].
 */
export default function WorkerTaskDetailPage() {
  const params = useParams<{ id: string }>();
  const session = useMockSession();
  const [liveTask, setLiveTask] = useState<MockTask | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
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
    }
    void load();
    const id = window.setInterval(() => {
      void load();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [params.id]);

  const task = useMemo(
    () =>
      liveTask ??
      getSessionTask(params.id) ??
      session.tasks.find((t) => t.id === params.id),
    [liveTask, params.id, session.tasks],
  );

  if (loading && !task) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-8" aria-busy="true" aria-label="Loading task">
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
        <Link href="/worker" className="text-ink underline dark:text-white">
          Back
        </Link>
      </div>
    );
  }

  if (task.proofType === "signed_check_in") {
    return <CheckInTaskView task={task} />;
  }

  return (
    <GithubHumanTaskView
      task={task}
      onTaskUpdated={(next) => setLiveTask(next)}
    />
  );
}

/**
 * Thin volunteer path — checklist preview + link to dedicated submit page.
 */
function CheckInTaskView(props: { task: MockTask }) {
  const { task } = props;
  return (
    <PageEnter className="space-y-6">
      <TaskHeader task={task} />
      <PayoutAgentRail taskId={task.id} mode="watch" />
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
 * Human GitHub UX: enter PR # → live merge SHA lookup → save + notify organiser.
 */
function GithubHumanTaskView(props: {
  task: MockTask;
  onTaskUpdated?: (task: MockTask) => void;
}) {
  const { task, onTaskUpdated } = props;
  const [phase, setPhase] = useState<AgentWorkPhase>(task.agentPhase ?? "awaiting_start");
  const [prNumber, setPrNumber] = useState(
    task.agentPrNumber ? String(task.agentPrNumber) : "",
  );
  const [mergeSha, setMergeSha] = useState(task.agentMergeSha ?? "");
  const [pull, setPull] = useState<GithubPullSnapshot | null>(null);
  const [lookupState, setLookupState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toasts, notify } = useToasts();
  /** Last merge SHA we already auto-saved / notified for (avoids duplicate POSTs). */
  const autoSavedShaRef = useRef<string | null>(
    task.agentMergeSha?.toLowerCase() ?? null,
  );

  const issueUrl = githubIssueUrl(task.repo, task.issue);
  const pullUrl = githubPullUrl(task.repo, prNumber || task.agentPrNumber);
  const repoParts = task.repo?.includes("/") ? task.repo.split("/") : null;

  useEffect(() => {
    setPhase(task.agentPhase ?? "awaiting_start");
    if (task.agentPrNumber) setPrNumber(String(task.agentPrNumber));
    if (task.agentMergeSha) {
      setMergeSha(task.agentMergeSha);
      autoSavedShaRef.current = task.agentMergeSha.toLowerCase();
    }
  }, [task.agentPhase, task.agentPrNumber, task.agentMergeSha]);

  /**
   * Agent watch: poll GitHub for PRs by the assigned worker login.
   * On merge, API saves SHA and Dev agent auto-signs the receipt for both desks.
   * Keeps polling until agentPhase is proof_submitted.
   */
  useEffect(() => {
    if (!task.workerEns || !task.githubLogin || !task.repo) return;
    if (task.agentPhase === "proof_submitted") return;

    let cancelled = false;
    async function watch() {
      try {
        const res = await fetch(
          `/api/tasks/${encodeURIComponent(task.id)}/watch-prs`,
          { cache: "no-store" },
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          task?: MockTask;
          detected?: { prNumber: number; merged: boolean; mergeCommitSha: string | null } | null;
          autoSign?: {
            status?: string;
            allHardFactsPass?: boolean;
            reason?: string;
          } | null;
        };
        if (cancelled) return;
        const prevSha = (task.agentMergeSha ?? "").toLowerCase();
        const nextSha = (data.task?.agentMergeSha ?? data.detected?.mergeCommitSha ?? "")
          .toLowerCase();
        if (data.task) onTaskUpdated?.(data.task);
        if (data.detected?.prNumber) {
          setPrNumber(String(data.detected.prNumber));
          if (data.detected.mergeCommitSha) {
            setMergeSha(data.detected.mergeCommitSha);
            setLookupState("ok");
          }
          if (data.autoSign?.status === "signed") {
            autoSavedShaRef.current = nextSha;
            notify(
              "success",
              data.autoSign.allHardFactsPass
                ? `Receipt signed · PR #${data.detected.prNumber} · organiser has it`
                : `Receipt signed · hard facts held on PR #${data.detected.prNumber}`,
            );
          } else if (data.detected.merged && nextSha && nextSha !== prevSha) {
            autoSavedShaRef.current = nextSha;
            notify(
              "success",
              `PR #${data.detected.prNumber} saved · signing receipt…`,
            );
          } else if (!task.agentPrNumber) {
            notify(
              "success",
              data.detected.merged
                ? `Agent watched merged PR #${data.detected.prNumber}`
                : `Agent watched PR #${data.detected.prNumber}`,
            );
          }
        }
      } catch {
        // next poll
      }
    }
    void watch();
    const id = window.setInterval(() => {
      void watch();
    }, 12_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [
    task.id,
    task.workerEns,
    task.githubLogin,
    task.repo,
    task.agentMergeSha,
    task.agentPrNumber,
    task.agentPhase,
    onTaskUpdated,
    notify,
  ]);

  /**
   * Looks up the PR on GitHub and fills merge SHA automatically.
   */
  useEffect(() => {
    const n = Number(prNumber);
    if (!repoParts || !Number.isInteger(n) || n < 1) {
      setLookupState("idle");
      setLookupError(null);
      setPull(null);
      if (!task.agentMergeSha) setMergeSha("");
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        setLookupState("loading");
        setLookupError(null);
        setPhase((prev) => (prev === "awaiting_start" ? "agent_working" : prev));
        try {
          const res = await fetch(
            `/api/github/pulls/${encodeURIComponent(repoParts[0]!)}/${encodeURIComponent(repoParts[1]!)}/${n}`,
            { cache: "no-store" },
          );
          const data = (await res.json()) as {
            pull?: GithubPullSnapshot;
            error?: string;
          };
          if (cancelled) return;
          if (!res.ok || !data.pull) {
            setLookupState("error");
            setLookupError(data.error ?? "Pull request not found");
            setPull(null);
            if (!task.agentMergeSha) setMergeSha("");
            return;
          }
          setPull(data.pull);
          if (!data.pull.merged || !data.pull.mergeCommitSha) {
            setLookupState("error");
            setLookupError("PR is not merged yet — merge it on GitHub first");
            setMergeSha("");
            return;
          }
          setMergeSha(data.pull.mergeCommitSha.toLowerCase());
          setLookupState("ok");
        } catch {
          if (!cancelled) {
            setLookupState("error");
            setLookupError("Failed to look up pull request");
            setPull(null);
          }
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [prNumber, repoParts?.[0], repoParts?.[1], task.agentMergeSha]);

  /**
   * Saves PR + merge SHA live and notifies the organiser desk.
   * Inputs: quiet skips error toasts (auto-save); force always POSTs (Save click).
   * Output: whether save succeeded.
   */
  async function savePr(opts?: { quiet?: boolean; force?: boolean }): Promise<boolean> {
    const quiet = opts?.quiet === true;
    const force = opts?.force === true;
    const n = Number(prNumber);
    if (!Number.isInteger(n) || n < 1) {
      if (!quiet) notify("error", "Enter a valid PR number.");
      return false;
    }
    if (lookupState !== "ok" || !/^[0-9a-f]{40}$/i.test(mergeSha)) {
      if (!quiet) notify("error", lookupError ?? "Wait for a merged PR lookup first.");
      return false;
    }
    const sha = mergeSha.toLowerCase();
    // Auto-save only: skip duplicate POST. Manual Save always hits the API.
    if (
      !force &&
      autoSavedShaRef.current === sha &&
      task.agentMergeSha?.toLowerCase() === sha
    ) {
      return true;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(task.id)}/pr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prNumber: n }),
      });
      const data = (await res.json()) as {
        task?: MockTask;
        pull?: GithubPullSnapshot;
        error?: string;
      };
      if (!res.ok) {
        if (!quiet) notify("error", data.error ?? "Failed to save PR");
        return false;
      }
      autoSavedShaRef.current = sha;
      if (data.task) {
        onTaskUpdated?.(data.task);
        setPhase(data.task.agentPhase ?? "pr_ready");
        if (data.task.agentMergeSha) setMergeSha(data.task.agentMergeSha);
      } else {
        setPhase("pr_ready");
      }
      if (data.pull) setPull(data.pull);
      notify("success", `PR #${n} saved · organiser notified`);
      return true;
    } finally {
      setSaving(false);
    }
  }

  /**
   * When a merge commit SHA exists (lookup or agent watch fill-in), save and notify organiser.
   */
  useEffect(() => {
    if (lookupState !== "ok") return;
    if (!/^[0-9a-f]{40}$/i.test(mergeSha)) return;
    const sha = mergeSha.toLowerCase();
    if (autoSavedShaRef.current === sha) return;
    if (task.agentMergeSha?.toLowerCase() === sha) {
      autoSavedShaRef.current = sha;
      return;
    }
    const n = Number(prNumber);
    if (!Number.isInteger(n) || n < 1) return;
    void savePr({ quiet: true });
    // savePr closes over latest prNumber / mergeSha / lookupState
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional auto-save on SHA appearance
  }, [lookupState, mergeSha, prNumber, task.agentMergeSha]);

  const showSubmitCta =
    phase === "pr_ready" || phase === "proof_submitted" || phase === "paid";

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <TaskHeader task={task} />
      <PayoutAgentRail taskId={task.id} mode="watch" />

      <section data-enter className="surface space-y-4 p-5">
        <div>
          <p className="label-caps">Agent watch + human fallback</p>
          <h2 className="mt-1 font-display text-title font-semibold text-ink dark:text-white">
            Agent watches your PR — or enter PR #
          </h2>
          <p className="mt-1 text-[13px] text-ink-mute">
            After assign, the worker agent polls GitHub for PRs by your login. When a merge commit
            SHA exists, it saves the PR and notifies the organiser. You can still type a PR # as
            fallback — save runs automatically once the merge SHA is found.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {issueUrl ? (
            <a
              href={issueUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex px-3 py-2 text-[13px]"
            >
              Open issue {task.issue}
            </a>
          ) : null}
          {pullUrl ? (
            <a
              href={pullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost inline-flex px-3 py-2 text-[13px]"
            >
              View PR
            </a>
          ) : null}
        </div>
      </section>

      <section data-enter className="surface p-4">
        <p className="label-caps">Pipeline</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {humanSteps.map((step) => {
            const active = step.id === phase;
            const done = phaseOrder(step.id) < phaseOrder(phase);
            return (
              <Chip key={step.id} tone={active ? "info" : done ? "neutral" : "neutral"}>
                {step.label}
              </Chip>
            );
          })}
        </div>
      </section>

      <section data-enter className="surface space-y-4 p-5">
        <div>
          <h2 className="font-display text-title font-semibold text-ink dark:text-white">
            Record merged PR
          </h2>
          <p className="mt-1 text-[13px] text-ink-mute">
            Type the PR number for this issue. Merge SHA fills automatically from GitHub.
          </p>
        </div>
        <label className="block max-w-xs space-y-1.5">
          <span className="label-caps">PR number</span>
          <input
            value={prNumber}
            onChange={(e) => setPrNumber(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="42"
            inputMode="numeric"
            className="input-field focus-ring font-mono"
          />
        </label>
        <div className="space-y-1.5">
          <span className="label-caps">Merge commit SHA</span>
          <div className="input-field flex min-h-[42px] items-center font-mono text-[12px] text-ink-mute">
            {lookupState === "loading"
              ? "Looking up merge commit…"
              : mergeSha || "— enters after a merged PR #"}
          </div>
          {lookupState === "ok" && pull ? (
            <p className="text-[12px] text-ink-mute">
              Live merged PR #{pull.prNumber} · @{pull.authorLogin}
              {pull.linkedIssues.length > 0
                ? ` · closes ${pull.linkedIssues.join(", ")}`
                : ""}
            </p>
          ) : null}
          {lookupState === "error" && lookupError ? (
            <p className="text-[12px] text-rose-700 dark:text-rose-300">{lookupError}</p>
          ) : null}
        </div>
        <Pressable
          type="button"
          className="btn-primary"
          disabled={saving || lookupState !== "ok"}
          onClick={() => void savePr({ force: true })}
        >
          {saving ? "Saving…" : "Save · notify organiser"}
        </Pressable>
      </section>

      <ChecklistPreview task={task} />

      {showSubmitCta ? (
        <section data-enter className="surface space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold">Sign proof receipt</h2>
          <p className="text-sm text-ink-mute">
            PR #{String(task.agentPrNumber ?? (prNumber || "—"))} ·{" "}
            {(task.agentMergeSha ?? (mergeSha || "—")).slice(0, 8)}… is on this task. Submit
            pre-fills it and runs live GitHub hard facts.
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
          <span className="inline-flex">
            <Chip tone="info">{task.repo}</Chip>
          </span>
        ) : null}
        {isGithub && task.issue && githubIssueUrl(task.repo, task.issue) ? (
          <a
            href={githubIssueUrl(task.repo, task.issue)!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex"
          >
            <Chip tone="neutral">{task.issue}</Chip>
          </a>
        ) : null}
        {task.agentPrNumber ? (
          <a
            href={githubPullUrl(task.repo, task.agentPrNumber) ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex"
          >
            <Chip tone="info">PR #{task.agentPrNumber}</Chip>
          </a>
        ) : null}
        {task.agentMergeSha ? (
          <Chip tone="neutral">{task.agentMergeSha.slice(0, 8)}…</Chip>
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
 * Numeric order for pipeline chips.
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
