/**
 * GitHub hard-fact checks for signed proof receipts (ADR 004 layer 1 / ADR 008).
 * Uses live PR snapshot when GITHUB_TOKEN is set; otherwise mock fixtures.
 */

import { isGithubLive } from "@/lib/github/config";
import { getPullSnapshot } from "@/lib/github/pulls";
import type {
  GithubBoundTask,
  GithubProofReceiptFields,
  GithubPullSnapshot,
  HardFactResult,
} from "@/lib/github/types";
import { mockEns, mockEnsGithubLogins } from "@/lib/mock/data";

/**
 * Whether the worker ENS exists in the mock directory (live ENS resolve comes later).
 */
function workerEnsResolves(workerEns: string): boolean {
  return mockEns.some((r) => r.name === workerEns);
}

/**
 * Builds ordered hard-fact pills from a receipt, bound task, and PR snapshot.
 * Inputs: receipt fields, task binding, PR snapshot, optional ENS→GitHub map.
 * Outputs: HardFactResult[]. Errors: none.
 */
export function checkGithubHardFactsFromSnapshot(
  receipt: GithubProofReceiptFields,
  task: GithubBoundTask,
  snapshot: GithubPullSnapshot | null,
  options?: {
    ensGithubLogins?: Record<string, string>;
  },
): HardFactResult[] {
  const ensGithubLogins = options?.ensGithubLogins ?? mockEnsGithubLogins;
  const expectedLogin = ensGithubLogins[receipt.workerEns];

  return [
    {
      label: "PR merged",
      ok: Boolean(snapshot?.merged),
    },
    {
      label: "Repo matches task",
      ok: Boolean(task.repo) && receipt.repo === task.repo,
    },
    {
      label: "Issue binding matches",
      ok:
        Boolean(task.issue) &&
        receipt.issue === task.issue &&
        Boolean(snapshot?.linkedIssues.includes(receipt.issue)),
    },
    {
      label: "Merge commit matches",
      ok:
        Boolean(snapshot?.mergeCommitSha) &&
        receipt.mergeCommitSha === snapshot?.mergeCommitSha &&
        /^[0-9a-f]{40}$/i.test(receipt.mergeCommitSha),
    },
    {
      label: "Worker ENS resolves",
      ok:
        receipt.workerEns === task.workerEns && workerEnsResolves(receipt.workerEns),
    },
    {
      label: "Task not paid before",
      ok: task.status !== "paid",
    },
    {
      label: "Author matches worker GitHub",
      ok:
        Boolean(expectedLogin) &&
        Boolean(snapshot?.authorLogin) &&
        snapshot!.authorLogin.toLowerCase() === expectedLogin.toLowerCase(),
    },
  ];
}

/**
 * Loads the PR (live or fixture) and runs hard-fact checks.
 * Inputs: receipt + task. Outputs: facts + snapshot + whether live was used.
 * Errors: propagates GitHub API errors in live mode.
 */
export async function verifyGithubHardFacts(
  receipt: GithubProofReceiptFields,
  task: GithubBoundTask,
  options?: {
    ensGithubLogins?: Record<string, string>;
    forceFixture?: boolean;
  },
): Promise<{
  hardFacts: HardFactResult[];
  allHardFactsPass: boolean;
  snapshot: GithubPullSnapshot | null;
  source: "live" | "fixture";
}> {
  const useLive = isGithubLive() && !options?.forceFixture;
  const snapshot = await getPullSnapshot(receipt.repo, receipt.prNumber, {
    forceFixture: !useLive,
  });

  const hardFacts = checkGithubHardFactsFromSnapshot(receipt, task, snapshot, {
    ensGithubLogins: options?.ensGithubLogins,
  });

  return {
    hardFacts,
    allHardFactsPass: hardFacts.every((f) => f.ok),
    snapshot,
    source: useLive ? "live" : "fixture",
  };
}
