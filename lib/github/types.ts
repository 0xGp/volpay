/**
 * Shared GitHub domain types for hard-fact verification (live or fixture).
 */

/** Structured proof receipt fields (ADR 008) — signature verified elsewhere. */
export interface GithubProofReceiptFields {
  taskId: string;
  workerEns: string;
  repo: string;
  prNumber: number;
  mergeCommitSha: string;
  issue: string;
}

/** Normalized PR snapshot used by hard-fact checks. */
export interface GithubPullSnapshot {
  repo: string;
  prNumber: number;
  /** GitHub `state`. Closed without `merged` is cancelled or rejected. */
  state: "open" | "closed";
  merged: boolean;
  mergeCommitSha: string | null;
  authorLogin: string;
  body: string;
  htmlUrl: string;
  linkedIssues: string[];
}

/** One hard-fact pill for the organiser gate UI. */
export interface HardFactResult {
  label: string;
  ok: boolean;
}

/** Task fields required for GitHub hard facts. */
export interface GithubBoundTask {
  id: string;
  repo?: string;
  issue?: string;
  workerEns: string;
  status: string;
}
