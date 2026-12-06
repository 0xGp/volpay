/**
 * GitHub deep links for worker desk (open repo / issue / compare / PR).
 */

/**
 * Builds https://github.com/{owner}/{name} from `owner/name`.
 * Inputs: repo full name. Outputs: URL or null when invalid.
 */
export function githubRepoUrl(repo: string | undefined | null): string | null {
  const full = repo?.trim();
  if (!full || !full.includes("/")) return null;
  const [owner, name] = full.split("/");
  if (!owner || !name) return null;
  return `https://github.com/${owner}/${name}`;
}

/**
 * Builds issue URL from repo + issue token (`#12` or `12`).
 */
export function githubIssueUrl(
  repo: string | undefined | null,
  issue: string | undefined | null,
): string | null {
  const base = githubRepoUrl(repo);
  if (!base || !issue?.trim()) return null;
  const n = issue.trim().replace(/^#/, "");
  if (!/^\d+$/.test(n)) return null;
  return `${base}/issues/${n}`;
}

/**
 * Opens the GitHub “new pull request” compare page for the repo.
 */
export function githubNewPullUrl(repo: string | undefined | null): string | null {
  const base = githubRepoUrl(repo);
  return base ? `${base}/compare` : null;
}

/**
 * Builds a pull request URL.
 */
export function githubPullUrl(
  repo: string | undefined | null,
  prNumber: number | string | undefined | null,
): string | null {
  const base = githubRepoUrl(repo);
  if (!base || prNumber === undefined || prNumber === null || prNumber === "") {
    return null;
  }
  const n = String(prNumber).replace(/^#/, "");
  if (!/^\d+$/.test(n)) return null;
  return `${base}/pull/${n}`;
}
