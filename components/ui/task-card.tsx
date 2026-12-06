import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { TaskStatusBadge } from "@/components/ui/status-badge";
import { githubIssueUrl, githubRepoUrl } from "@/lib/github/urls";
import { marketTagLabel } from "@/lib/market/tags";
import {
  getEnsProfile,
  profileAvatarForEns,
  profileLabelForEns,
  type MockTask,
} from "@/lib/mock/data";

/**
 * Shared task card for organiser, worker, and public boards.
 * Profile = GitHub name + avatar; payout line = assigned ENSv2 (not personal ENS).
 * Inputs: task, optional link, compact flag, optional className to drop the frame inside a pin.
 * Output: a task summary article.
 * Errors: none.
 */
export function TaskCard({
  task,
  href,
  actionLabel,
  compact = false,
  className = "",
}: {
  task: MockTask;
  href?: string;
  actionLabel?: string;
  compact?: boolean;
  /** Extra classes when the card sits inside another pin. */
  className?: string;
}) {
  const proofLabel =
    task.proofType === "github_security_pr" ? "GitHub PR proof" : "Signed check-in proof";
  const listed = !task.workerEns;
  const profile = getEnsProfile(task.workerEns);
  const githubLabel = listed
    ? task.githubLogin
      ? `@${task.githubLogin}`
      : "Open market"
    : profileLabelForEns(task.workerEns);
  const avatar = listed
    ? task.githubLogin
      ? `https://github.com/${task.githubLogin}.png`
      : undefined
    : profileAvatarForEns(task.workerEns ?? "");

  return (
    <article
      className={`border border-mist-line bg-white p-3 dark:border-white/10 dark:bg-[#111827] ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-3">
        <TaskStatusBadge status={task.status} />
        <span className="text-[12px] font-semibold tabular-nums text-ink-mute">${task.bountyUsd}</span>
      </div>

      <h3 className="mt-3 font-medium text-ink dark:text-white">{task.title}</h3>

      <div className="mt-3 flex items-center gap-2">
        <Avatar
          src={avatar}
          name={githubLabel}
          alt={`${githubLabel} avatar`}
          size="sm"
        />
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-ink dark:text-white">{githubLabel}</p>
          <p className="truncate font-mono text-[11px] text-ink-faint">
            {listed
              ? `market · ${task.marketStatus ?? "listed"}`
              : `pay → ${task.workerEns}`}
          </p>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {listed ? <Chip tone="info">Listed</Chip> : null}
        {task.tags?.map((tag) => (
          <Chip key={tag} tone="neutral">
            {marketTagLabel(tag)}
          </Chip>
        ))}
        <Chip tone={task.proofType === "github_security_pr" ? "info" : "neutral"}>{proofLabel}</Chip>
        {profile?.personalEns && !compact ? (
          <Chip tone="neutral">personal {profile.personalEns}</Chip>
        ) : null}
        {task.repo && githubRepoUrl(task.repo) ? (
          <a
            href={githubRepoUrl(task.repo)!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex"
            onClick={(e) => e.stopPropagation()}
          >
            <Chip tone="neutral">{task.repo}</Chip>
          </a>
        ) : null}
        {task.issue && githubIssueUrl(task.repo, task.issue) ? (
          <a
            href={githubIssueUrl(task.repo, task.issue)!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex"
            onClick={(e) => e.stopPropagation()}
          >
            <Chip tone="neutral">{task.issue}</Chip>
          </a>
        ) : null}
      </div>

      {href && actionLabel ? (
        <div className="mt-4 flex items-center justify-end">
          <Link href={href} className="text-[12px] font-semibold text-sky-deep dark:text-sky-soft">
            {actionLabel}
          </Link>
        </div>
      ) : null}
    </article>
  );
}
