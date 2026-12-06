"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { Masonry, MasonryPin } from "@/components/ui/masonry";
import { StatCard } from "@/components/ui/stat-card";
import { Avatar } from "@/components/ui/avatar";
import { TaskStatusBadge } from "@/components/ui/status-badge";
import { TaskCard } from "@/components/ui/task-card";
import { BoardStatusFilter } from "@/components/ui/board-status-filter";
import {
  TaskBoardSkeleton,
  TaskBoardStatSkeleton,
} from "@/components/ui/task-board-skeleton";
import { IconBoard, IconPayout, IconPlus } from "@/components/ui/icons";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import {
  BOARD_FILTER_OPTIONS,
  countBoardFilters,
  filterBoardTasks,
  type BoardFilterId,
} from "@/lib/market/board-filter";
import {
  MOCK_CONNECTED_GITHUB,
  getEnsProfile,
  profileLabelForEns,
  type MockProof,
  type MockTask,
  type MockTaskClaim,
} from "@/lib/mock/data";
import { takeOptimisticTask } from "@/lib/live/optimistic-task";
import { useLiveTasks } from "@/lib/live/use-live-tasks";
import { useMockSession } from "@/lib/mock/session-store";

const columns = [
  { id: "open", label: "Open", filterId: "open" as const },
  { id: "submitted", label: "Submitted", filterId: "submitted" as const },
  { id: "reviewing", label: "Review", filterId: "review" as const },
  { id: "paid", label: "Paid", filterId: "paid" as const },
] as const;

/**
 * One security-PR pin for the organiser masonry.
 * Height follows proof chips and whether a signed receipt is present.
 * Inputs: assigned GitHub bounty task.
 * Output: a review card linking to the proof page.
 * Errors: none.
 */
function ReviewPin({
  task,
  proof,
}: {
  task: MockTask;
  proof?: MockProof | null;
}) {
  const listed = !task.workerEns;
  const profile = getEnsProfile(task.workerEns);
  const githubLabel = listed
    ? task.githubLogin
      ? `@${task.githubLogin}`
      : "Open market"
    : profileLabelForEns(task.workerEns);
  const factsPass = proof?.hardFacts.every((f) => f.ok) ?? false;
  const ai = proof?.aiVerdict;

  return (
    <MasonryPin>
      <article className="surface p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium text-ink dark:text-white">{task.title}</p>
          <TaskStatusBadge status={task.status} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Avatar
            src={
              listed && task.githubLogin
                ? `https://github.com/${task.githubLogin}.png`
                : profile?.avatar
            }
            name={githubLabel}
            size="sm"
            alt={`${githubLabel} avatar`}
          />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-ink dark:text-white">
              {githubLabel}
            </p>
            <p className="truncate font-mono text-[11px] text-ink-faint">
              {listed
                ? `market · ${task.marketStatus ?? "listed"}`
                : `pay → ${task.workerEns}`}
            </p>
          </div>
          <span className="ml-auto text-[12px] font-semibold tabular-nums text-ink-mute">
            ${task.bountyUsd}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip tone="neutral">
            {task.repo}
            {task.issue ? ` · ${task.issue}` : ""}
          </Chip>
          {proof ? (
            <Chip tone={factsPass ? "info" : "danger"}>
              Hard facts {factsPass ? "pass" : "fail"}
            </Chip>
          ) : (
            <Chip tone="neutral">No proof yet</Chip>
          )}
          {ai ? (
            <Chip tone={ai === "pass" ? "info" : ai === "fail" ? "danger" : "neutral"}>
              AI {ai}
            </Chip>
          ) : null}
        </div>
        {task.status === "rejected" ? (
          <p className="mt-3 text-[12px] text-[#C5221F]">
            Pull request closed without a merge. No payment.
          </p>
        ) : proof?.receipt?.mergeCommitSha || task.agentMergeSha ? (
          <p className="mt-3 break-all font-mono text-[12px] text-ink-mute">
            {task.agentPrNumber ? `PR #${task.agentPrNumber} · ` : proof?.receipt ? `PR #${proof.receipt.prNumber} · ` : ""}
            {proof?.receipt?.mergeCommitSha ?? task.agentMergeSha}
          </p>
        ) : (
          <p className="mt-3 text-[12px] text-ink-mute">Waiting on a merged pull request.</p>
        )}
        <div className="mt-3 flex items-center justify-between text-[12px] text-ink-mute">
          <span>Validate → debate → pay</span>
          <Link href={`/organiser/proofs/${task.id}`} className="font-semibold text-ink dark:text-white">
            Review
          </Link>
        </div>
      </article>
    </MasonryPin>
  );
}

/**
 * Organiser board — three KPI cards, then a Pinterest masonry of
 * GitHub connect, proof-review pins, and status lanes (uneven heights).
 */
export default function OrganiserTaskBoardPage() {
  const { toasts } = useToasts();
  const { openConnect } = useConnectIdentity();
  const session = useMockSession();
  const {
    tasks: liveTasks,
    loading: tasksLoading,
    source: tasksSource,
    reload: reloadTasks,
  } = useLiveTasks(8000);
  const [optimisticTask, setOptimisticTask] = useState<MockTask | null>(null);
  const [proofsByTask, setProofsByTask] = useState<Record<string, MockProof>>(
    {},
  );
  const [claims, setClaims] = useState<MockTaskClaim[]>([]);
  const [claimBusy, setClaimBusy] = useState<string | null>(null);
  const [boardFilter, setBoardFilter] = useState<BoardFilterId>("all");
  const githubConnected = session.organiserGithubConnected;
  const gh = session.organiserGithub;
  const githubLogin = gh?.login ?? "org";
  const githubName = gh?.displayName ?? githubLogin;
  const githubAvatar =
    gh?.avatarUrl || `https://github.com/${githubLogin}.png`;

  useEffect(() => {
    const stashed = takeOptimisticTask();
    if (!stashed) return;
    setOptimisticTask(stashed);
    void reloadTasks({ showLoading: true });
  }, [reloadTasks]);

  const boardTasks = useMemo(() => {
    if (!optimisticTask) return liveTasks;
    if (liveTasks.some((t) => t.id === optimisticTask.id)) return liveTasks;
    return [optimisticTask, ...liveTasks];
  }, [liveTasks, optimisticTask]);

  useEffect(() => {
    if (
      optimisticTask &&
      liveTasks.some((t) => t.id === optimisticTask.id)
    ) {
      setOptimisticTask(null);
    }
  }, [liveTasks, optimisticTask]);

  const open = boardTasks.filter(
    (t) => t.status === "open" || t.status === "submitted",
  ).length;
  const review = boardTasks.filter(
    (t) => t.status === "reviewing" || t.status === "submitted",
  ).length;
  const paid = boardTasks.filter((t) => t.status === "paid").length;

  const prTasks = useMemo(
    () => boardTasks.filter((task) => task.proofType === "github_security_pr"),
    [boardTasks],
  );

  const showSkeleton = tasksLoading;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/proofs", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { proofs?: Record<string, MockProof> };
        if (!cancelled) setProofsByTask(data.proofs ?? {});
      } catch {
        if (!cancelled) setProofsByTask({});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [boardTasks.length]);

  useEffect(() => {
    let cancelled = false;
    async function loadClaims() {
      try {
        const res = await fetch("/api/claims", { cache: "no-store" });
        const data = (await res.json()) as { claims?: MockTaskClaim[] };
        if (!cancelled && res.ok) setClaims(data.claims ?? []);
      } catch {
        if (!cancelled) setClaims([]);
      }
    }
    void loadClaims();
    const id = window.setInterval(() => {
      void loadClaims();
    }, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [boardTasks.length]);

  const listedCount = boardTasks.filter(
    (t) => !t.workerEns || t.marketStatus === "listed" || t.marketStatus === "claimed",
  ).length;

  const pendingClaims = useMemo(
    () => claims.filter((c) => c.status === "pending"),
    [claims],
  );
  const filterCounts = useMemo(
    () => countBoardFilters(boardTasks, pendingClaims),
    [boardTasks, pendingClaims],
  );
  const filteredTasks = useMemo(
    () => filterBoardTasks(boardTasks, boardFilter),
    [boardTasks, boardFilter],
  );
  const filterLabel =
    BOARD_FILTER_OPTIONS.find((o) => o.id === boardFilter)?.label ?? "All";
  const filteredCount =
    boardFilter === "claims"
      ? pendingClaims.length + filteredTasks.length
      : filteredTasks.length;

  async function acceptClaim(claimId: string) {
    setClaimBusy(claimId);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/accept`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Accept failed");
      setClaims((prev) => prev.filter((c) => c.id !== claimId));
      await reloadTasks({ showLoading: false });
    } catch {
      // toast via silent — board reloads claims on next poll
    } finally {
      setClaimBusy(null);
    }
  }

  async function rejectClaim(claimId: string) {
    setClaimBusy(claimId);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/reject`, {
        method: "POST",
      });
      if (res.ok) setClaims((prev) => prev.filter((c) => c.id !== claimId));
    } finally {
      setClaimBusy(null);
    }
  }

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Organiser desk"
        title="Market board"
        description={`List bounties → vet claims → assign ENSv2 → validate proof → governed payout. Board: ${tasksSource}${boardTasks.length ? ` · ${boardTasks.length} live` : ""}${listedCount ? ` · ${listedCount} market` : ""}${optimisticTask && tasksLoading ? " · updating…" : ""}.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Pressable
              type="button"
              className="btn-ghost"
              onClick={() => void reloadTasks({ showLoading: true })}
            >
              Refresh
            </Pressable>
            <Link href="/organiser/tasks/new" className="btn-primary gap-2">
              <IconPlus className="h-4 w-4" />
              List task
            </Link>
          </div>
        }
      />

      {showSkeleton ? (
        <>
          <TaskBoardStatSkeleton />
          <TaskBoardSkeleton pins={5} />
        </>
      ) : (
        <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Active"
          value={String(open)}
          hint="open + submitted"
          tone="sky"
          icon={<IconBoard className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="In review"
          value={String(review)}
          hint="proof / AI debate"
          tone="lilac"
          icon={<IconBoard className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Paid"
          value={String(paid)}
          hint="on-chain allowed"
          tone="white"
          icon={<IconPayout className="h-3.5 w-3.5" />}
        />
      </div>

      <BoardStatusFilter
        value={boardFilter}
        counts={filterCounts}
        onChange={setBoardFilter}
      />

      <Masonry>
        {boardFilter === "all" ? (
          <>
            <MasonryPin>
              <section className="surface flex flex-col gap-3 p-4">
                <div className="flex items-start gap-3">
                  {githubConnected ? (
                    <Avatar
                      src={githubAvatar}
                      name={`@${githubLogin}`}
                      size="md"
                      alt={`@${githubLogin}`}
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="label-caps">GitHub org</p>
                    <p className="mt-1 font-display text-title font-semibold text-ink dark:text-white">
                      {githubConnected
                        ? `${MOCK_CONNECTED_GITHUB.org} / ${MOCK_CONNECTED_GITHUB.repo}`
                        : "Connect an org repo to list market bounties"}
                    </p>
                    <p className="mt-1 text-[12px] text-ink-mute">
                      Signed in as @{githubLogin}
                      {githubName !== githubLogin ? ` · ${githubName}` : ""} · list → claim → assign
                      ENSv2
                    </p>
                  </div>
                </div>
                {githubConnected ? (
                  <Chip tone="info" className="self-start">Connected</Chip>
                ) : (
                  <Pressable type="button" className="btn-primary" onClick={() => openConnect()}>
                    Connect
                  </Pressable>
                )}
              </section>
            </MasonryPin>

            <MasonryPin>
              <section className="surface p-4">
                <p className="label-caps">Claim inbox</p>
                <h2 className="mt-0.5 font-display text-title font-semibold text-ink dark:text-white">
                  Market claims
                </h2>
                <div className="mt-3">
                  <Chip tone={pendingClaims.length ? "info" : "neutral"}>
                    {pendingClaims.length} pending
                  </Chip>
                </div>
                <div className="mt-3 space-y-3">
                  {pendingClaims.length === 0 ? (
                    <p className="text-[12px] text-ink-mute">
                      Workers claim listed bounties here. Accept assigns exclusive ENSv2.
                    </p>
                  ) : (
                    pendingClaims.map((claim) => (
                      <div
                        key={claim.id}
                        className="rounded-card border border-mist-line p-3 dark:border-white/10"
                      >
                        <p className="text-[13px] font-semibold text-ink dark:text-white">
                          @{claim.workerGithubLogin}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-faint">
                          pay → {claim.workerEns}
                        </p>
                        {claim.skillsSnapshot ? (
                          <p className="mt-1 line-clamp-2 text-[12px] text-ink-mute">
                            {claim.skillsSnapshot}
                          </p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-ink-faint">task {claim.taskId}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Pressable
                            type="button"
                            className="btn-primary px-3 py-1.5 text-[12px]"
                            disabled={claimBusy === claim.id}
                            onClick={() => void acceptClaim(claim.id)}
                          >
                            Assign
                          </Pressable>
                          <Pressable
                            type="button"
                            className="btn-ghost px-3 py-1.5 text-[12px]"
                            disabled={claimBusy === claim.id}
                            onClick={() => void rejectClaim(claim.id)}
                          >
                            Decline
                          </Pressable>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </MasonryPin>

            <MasonryPin>
              <section className="surface p-4">
                <p className="label-caps">Validation lane</p>
                <h2 className="mt-0.5 font-display text-title font-semibold text-ink dark:text-white">
                  Security PR review
                </h2>
                <div className="mt-3">
                  <Chip tone="info">{prTasks.length} PRs</Chip>
                </div>
                <p className="mt-3 text-[12px] text-ink-mute">
                  Signed receipt, hard facts, then AI verdict before a governed payout.
                </p>
              </section>
            </MasonryPin>

            {columns.map((column, index) => {
              const items = boardTasks.filter((task) => task.status === column.id);
              const reviewTask = prTasks[index];
              return (
                <Fragment key={column.id}>
                  <MasonryPin>
                    <div className="surface p-4">
                      <div className="mb-4 flex items-center justify-between gap-2 border-b border-mist-line pb-3 dark:border-white/10">
                        <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                          {column.label}
                        </h2>
                        <Chip>
                          {items.length} {items.length === 1 ? "task" : "tasks"}
                        </Chip>
                      </div>
                      <div className="space-y-3">
                        {items.map((item) => (
                          <TaskCard
                            key={item.id}
                            task={item}
                            compact
                            href={`/organiser/proofs/${item.id}`}
                            actionLabel={
                              item.status === "submitted" || item.status === "reviewing"
                                ? "Review"
                                : "Open"
                            }
                          />
                        ))}
                      </div>
                    </div>
                  </MasonryPin>
                  {reviewTask ? (
                    <ReviewPin task={reviewTask} proof={proofsByTask[reviewTask.id]} />
                  ) : null}
                </Fragment>
              );
            })}
            {prTasks.slice(columns.length).map((task) => (
              <ReviewPin key={task.id} task={task} proof={proofsByTask[task.id]} />
            ))}
          </>
        ) : (
          <>
            <MasonryPin>
              <section className="surface p-4">
                <p className="label-caps">Filtered</p>
                <h2 className="mt-0.5 font-display text-title font-semibold text-ink dark:text-white">
                  {filterLabel}
                </h2>
                <div className="mt-3">
                  <Chip tone={filteredCount ? "info" : "neutral"}>
                    {filteredCount} {filteredCount === 1 ? "item" : "items"}
                  </Chip>
                </div>
              </section>
            </MasonryPin>

            {boardFilter === "claims"
              ? pendingClaims.map((claim) => (
                  <MasonryPin key={claim.id}>
                    <div className="surface p-4">
                      <p className="label-caps">Pending claim</p>
                      <p className="mt-1 text-[13px] font-semibold text-ink dark:text-white">
                        @{claim.workerGithubLogin}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-faint">
                        pay → {claim.workerEns}
                      </p>
                      {claim.skillsSnapshot ? (
                        <p className="mt-1 line-clamp-2 text-[12px] text-ink-mute">
                          {claim.skillsSnapshot}
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-ink-faint">task {claim.taskId}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Pressable
                          type="button"
                          className="btn-primary px-3 py-1.5 text-[12px]"
                          disabled={claimBusy === claim.id}
                          onClick={() => void acceptClaim(claim.id)}
                        >
                          Assign
                        </Pressable>
                        <Pressable
                          type="button"
                          className="btn-ghost px-3 py-1.5 text-[12px]"
                          disabled={claimBusy === claim.id}
                          onClick={() => void rejectClaim(claim.id)}
                        >
                          Decline
                        </Pressable>
                      </div>
                    </div>
                  </MasonryPin>
                ))
              : null}

            {filteredTasks.map((item) =>
              item.proofType === "github_security_pr" &&
              (boardFilter === "review" || boardFilter === "submitted") ? (
                <ReviewPin
                  key={item.id}
                  task={item}
                  proof={proofsByTask[item.id]}
                />
              ) : (
                <MasonryPin key={item.id}>
                  <div className="border border-mist-line bg-white dark:border-white/10 dark:bg-[#111827]">
                    <TaskCard
                      task={item}
                      compact
                      href={`/organiser/proofs/${item.id}`}
                      actionLabel={
                        item.status === "submitted" || item.status === "reviewing"
                          ? "Review"
                          : "Open"
                      }
                      className="border-0 bg-transparent dark:bg-transparent"
                    />
                  </div>
                </MasonryPin>
              ),
            )}

            {filteredCount === 0 ? (
              <MasonryPin>
                <p className="surface px-4 py-5 text-[13px] text-ink-mute">
                  No {filterLabel.toLowerCase()} items right now.
                </p>
              </MasonryPin>
            ) : null}
          </>
        )}
      </Masonry>


        </>
      )}
    </PageEnter>
  );
}
