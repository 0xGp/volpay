"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { Masonry, MasonryPin } from "@/components/ui/masonry";
import { StatCard } from "@/components/ui/stat-card";
import { Avatar } from "@/components/ui/avatar";
import { TaskStatusBadge } from "@/components/ui/status-badge";
import { TaskCard } from "@/components/ui/task-card";
import { IconBoard, IconPayout, IconPlus } from "@/components/ui/icons";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import {
  readGithubCallbackParams,
  startGithubOAuthOrMock,
} from "@/lib/github/connect-client";
import {
  MOCK_CONNECTED_GITHUB,
  MOCK_ORGANISER,
  getEnsProfile,
  profileLabelForEns,
  type MockProof,
  type MockTask,
} from "@/lib/mock/data";
import { useLiveTasks } from "@/lib/live/use-live-tasks";
import {
  connectOrganiserGithub,
  useMockSession,
} from "@/lib/mock/session-store";

const columns = [
  { id: "open", label: "To do" },
  { id: "submitted", label: "In progress" },
  { id: "reviewing", label: "Review" },
  { id: "paid", label: "Completed" },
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
  const profile = getEnsProfile(task.workerEns);
  const githubLabel = profileLabelForEns(task.workerEns);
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
            src={profile?.avatar}
            name={githubLabel}
            size="sm"
            alt={`${githubLabel} avatar`}
          />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-ink dark:text-white">
              {githubLabel}
            </p>
            <p className="truncate font-mono text-[11px] text-ink-faint">pay → {task.workerEns}</p>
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
  const { toasts, notify } = useToasts();
  const oauthHandled = useRef(false);
  const session = useMockSession();
  const {
    tasks: liveTasks,
    source: tasksSource,
    reload: reloadTasks,
  } = useLiveTasks(8000);
  const [proofsByTask, setProofsByTask] = useState<Record<string, MockProof>>(
    {},
  );
  const githubConnected = session.organiserGithubConnected;
  const gh = session.organiserGithub;
  const githubLogin = gh?.login ?? MOCK_ORGANISER.github.login;
  const githubName = gh?.displayName ?? githubLogin;
  const githubAvatar =
    gh?.avatarUrl || `https://github.com/${githubLogin}.png`;
  const open = liveTasks.filter((t) => t.status === "open" || t.status === "submitted").length;
  const review = liveTasks.filter((t) => t.status === "reviewing" || t.status === "submitted")
    .length;
  const paid = liveTasks.filter((t) => t.status === "paid").length;

  const prTasks = useMemo(
    () => liveTasks.filter((task) => task.proofType === "github_security_pr"),
    [liveTasks],
  );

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
  }, [liveTasks.length]);

  useEffect(() => {
    if (oauthHandled.current) return;
    const cb = readGithubCallbackParams(window.location.search.replace(/^\?/, ""));
    if (!cb.status) return;
    oauthHandled.current = true;
    window.history.replaceState({}, "", "/organiser");
    if (cb.status === "connected") {
      const login = cb.login ?? MOCK_ORGANISER.github.login;
      connectOrganiserGithub({
        login,
        displayName: login,
        avatarUrl: `https://github.com/${login}.png`,
      });
      notify("success", `GitHub @${login} — org desk ready`);
      return;
    }
    notify("error", `GitHub connect failed (${cb.reason ?? "oauth"})`);
  }, [notify]);

  /**
   * Starts OAuth when configured; otherwise mock-connects the org desk.
   */
  async function onConnectGithub() {
    try {
      const mode = await startGithubOAuthOrMock("organiser");
      if (mode === "mock") {
        connectOrganiserGithub({
          login: MOCK_ORGANISER.github.login,
          displayName: MOCK_ORGANISER.github.login,
          avatarUrl: `https://github.com/${MOCK_ORGANISER.github.login}.png`,
        });
        notify(
          "success",
          `Connected @${MOCK_ORGANISER.github.login} (mock — add OAuth env for live)`,
        );
      }
    } catch {
      notify("error", "Could not start GitHub connect");
    }
  }

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Organiser desk"
        title="Org bounty board"
        description={`Connect GitHub → assign ENSv2 workers → validate proof → governed payout. Board: ${tasksSource}${liveTasks.length ? ` · ${liveTasks.length} live` : ""}.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Pressable type="button" className="btn-ghost" onClick={() => void reloadTasks()}>
              Refresh
            </Pressable>
            <Link href="/organiser/tasks/new" className="btn-primary gap-2">
              <IconPlus className="h-4 w-4" />
              Add task
            </Link>
          </div>
        }
      />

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

      <Masonry>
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
                    : "Connect an org repo to post assigned bounties"}
                </p>
                <p className="mt-1 text-[12px] text-ink-mute">
                  Signed in as @{githubLogin}
                  {githubName !== githubLogin ? ` · ${githubName}` : ""} · assign worker ENSv2 on
                  create
                </p>
              </div>
            </div>
            {githubConnected ? (
              <Chip tone="info" className="self-start">Connected</Chip>
            ) : (
              <Pressable type="button" className="btn-primary" onClick={() => void onConnectGithub()}>
                Connect GitHub
              </Pressable>
            )}
          </section>
        </MasonryPin>

        <MasonryPin>
          <section className="surface p-4">
            <p className="label-caps">Validation queue</p>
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
          const items = liveTasks.filter((task) => task.status === column.id);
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
                        href={
                          item.status === "submitted" || item.status === "reviewing"
                            ? `/organiser/proofs/${item.id}`
                            : `/organiser/proofs/${item.id}`
                        }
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
          <ReviewPin key={task.id} task={task} />
        ))}
      </Masonry>
    </PageEnter>
  );
}
