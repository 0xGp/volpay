/**
 * Pull request fetch + normalize for hard-fact verification.
 */

import { isGithubLive, parseRepoFullName } from "@/lib/github/config";
import { classifyPullLife, type PullLife } from "@/lib/github/pull-life";
import { GithubApiError, githubGetJson } from "@/lib/github/rest";
import type { GithubPullSnapshot } from "@/lib/github/types";
import {
  findGithubPrFixture,
  type MockGithubPrFixture,
} from "@/lib/mock/data";

/** Subset of GitHub Get Pull Request JSON we consume. */
interface GithubPullApiResponse {
  number: number;
  state: "open" | "closed";
  merged: boolean;
  merge_commit_sha: string | null;
  body: string | null;
  html_url: string;
  user: { login: string } | null;
}

/**
 * Extracts linked issue refs like `#12` from a PR body (`Fixes #N` / `Closes #N` / bare `#N`).
 * Inputs: PR body markdown. Outputs: unique `#N` strings. Errors: none.
 */
export function extractLinkedIssuesFromBody(body: string | null | undefined): string[] {
  if (!body) return [];
  const found = new Set<string>();
  const re = /(?:fixes|closes|resolves)?\s*#(\d+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    found.add(`#${m[1]}`);
  }
  return [...found];
}

/**
 * Maps a fixture row into the shared pull snapshot shape.
 */
export function snapshotFromFixture(fixture: MockGithubPrFixture): GithubPullSnapshot {
  return {
    repo: fixture.repo,
    prNumber: fixture.prNumber,
    state: fixture.merged ? "closed" : "open",
    merged: fixture.merged,
    mergeCommitSha: fixture.mergeCommitSha,
    authorLogin: fixture.authorLogin,
    body: fixture.linkedIssues.map((i) => `Fixes ${i}`).join("\n"),
    htmlUrl: `https://github.com/${fixture.repo}/pull/${fixture.prNumber}`,
    linkedIssues: [...fixture.linkedIssues],
  };
}

/**
 * Loads a PR snapshot from fixtures (no network).
 * Inputs: repo full name + PR number. Outputs: snapshot or null. Errors: none.
 */
export function getPullSnapshotFromFixture(
  repo: string,
  prNumber: number,
): GithubPullSnapshot | null {
  const fixture = findGithubPrFixture(repo, prNumber);
  return fixture ? snapshotFromFixture(fixture) : null;
}

/**
 * Fetches a pull request from GitHub REST and normalizes it.
 * Inputs: repo `owner/name`, prNumber. Outputs: GithubPullSnapshot.
 * Errors: GithubApiError / Error from githubGetJson; parseRepoFullName.
 */
export async function fetchPullSnapshotLive(
  repo: string,
  prNumber: number,
): Promise<GithubPullSnapshot> {
  const { owner, name } = parseRepoFullName(repo);
  const data = await githubGetJson<GithubPullApiResponse>(
    `/repos/${owner}/${name}/pulls/${prNumber}`,
  );
  const body = data.body ?? "";
  return {
    repo,
    prNumber: data.number,
    state: data.state === "closed" ? "closed" : "open",
    merged: Boolean(data.merged),
    mergeCommitSha: data.merge_commit_sha,
    authorLogin: data.user?.login ?? "",
    body,
    htmlUrl: data.html_url,
    linkedIssues: extractLinkedIssuesFromBody(body),
  };
}

/**
 * Resolves a PR snapshot: live API when token mode is live, else fixtures.
 * Inputs: repo, prNumber, optional forceFixture. Outputs: snapshot or null (fixture miss).
 * Errors: propagates live API errors.
 */
export async function getPullSnapshot(
  repo: string,
  prNumber: number,
  options?: { forceFixture?: boolean },
): Promise<GithubPullSnapshot | null> {
  if (options?.forceFixture || !isGithubLive()) {
    return getPullSnapshotFromFixture(repo, prNumber);
  }
  return fetchPullSnapshotLive(repo, prNumber);
}

/**
 * Reads whether a pull request is merged, still open, or rejected.
 * Inputs: repo full name and PR number. Output: pull life, or null when GitHub cannot be read.
 * Errors: none — upstream failures return null so a task is not marked rejected by a blip.
 * A 404 is deleted, which is rejected. A fixture miss is null, not deleted.
 */
export async function readPullLife(
  repo: string,
  prNumber: number,
): Promise<PullLife | null> {
  try {
    const snapshot = await getPullSnapshot(repo, prNumber);
    if (!snapshot) return null;
    return classifyPullLife({
      found: true,
      merged: snapshot.merged,
      state: snapshot.state,
    });
  } catch (err) {
    if (err instanceof GithubApiError && err.status === 404) return "rejected";
    return null;
  }
}

/** Compact PR row returned by the worker-agent watch poll. */
export interface WatchedPull {
  prNumber: number;
  title: string;
  state: "open" | "closed";
  merged: boolean;
  mergeCommitSha: string | null;
  htmlUrl: string;
  authorLogin: string;
  linkedIssues: string[];
}

interface GithubPullListItem {
  number: number;
  title: string;
  state: "open" | "closed";
  merged_at: string | null;
  merge_commit_sha: string | null;
  html_url: string;
  body: string | null;
  user: { login: string } | null;
}

/**
 * Polls GitHub for PRs by a worker login on a repo (agent watch).
 * Prefer open PRs by author; include recently closed/merged by same author.
 * Inputs: repo `owner/name`, author login, optional issue `#N` filter.
 * Outputs: matching WatchedPull rows (newest first). Errors: GithubApiError.
 */
export async function watchPullsByAuthor(opts: {
  repo: string;
  authorLogin: string;
  issue?: string;
}): Promise<WatchedPull[]> {
  const { owner, name } = parseRepoFullName(opts.repo);
  const author = opts.authorLogin.trim().replace(/^@/, "").toLowerCase();
  if (!author) return [];

  const open = await githubGetJson<GithubPullListItem[]>(
    `/repos/${owner}/${name}/pulls`,
    { state: "open", per_page: "30", sort: "updated", direction: "desc" },
  );
  const closed = await githubGetJson<GithubPullListItem[]>(
    `/repos/${owner}/${name}/pulls`,
    { state: "closed", per_page: "20", sort: "updated", direction: "desc" },
  );

  const issueNeedle = opts.issue?.replace(/^#/, "").trim();
  const seen = new Set<number>();
  const out: WatchedPull[] = [];

  for (const pr of [...open, ...closed]) {
    const login = pr.user?.login?.toLowerCase() ?? "";
    if (login !== author) continue;
    if (seen.has(pr.number)) continue;
    seen.add(pr.number);

    const linkedIssues = extractLinkedIssuesFromBody(pr.body);
    if (issueNeedle) {
      const hit = linkedIssues.some((i) => i.replace(/^#/, "") === issueNeedle);
      // Prefer issue-linked PRs but still keep author matches if none link yet
      if (!hit && linkedIssues.length > 0) continue;
    }

    out.push({
      prNumber: pr.number,
      title: pr.title,
      state: pr.state === "closed" ? "closed" : "open",
      merged: Boolean(pr.merged_at),
      mergeCommitSha: pr.merge_commit_sha,
      htmlUrl: pr.html_url,
      authorLogin: pr.user?.login ?? "",
      linkedIssues,
    });
  }

  return out;
}
