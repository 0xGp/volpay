/**
 * Thin GitHub REST helper (native fetch — no Octokit dependency).
 */

import { getGithubConfig } from "@/lib/github/config";

export class GithubApiError extends Error {
  readonly status: number;
  readonly path: string;

  /**
   * @param status - HTTP status from GitHub
   * @param path - request path (no token)
   * @param message - safe error text
   */
  constructor(status: number, path: string, message: string) {
    super(message);
    this.name = "GithubApiError";
    this.status = status;
    this.path = path;
  }
}

/**
 * GET a GitHub REST path with Accept + API version headers.
 * Inputs: path (e.g. `/repos/o/r/pulls/1`), optional query. Outputs: JSON.
 * Errors: GithubApiError on non-2xx; Error when live mode has no token.
 */
export async function githubGetJson<T>(
  path: string,
  query?: Record<string, string>,
): Promise<T> {
  const cfg = getGithubConfig();
  if (!cfg.token) {
    throw new Error("GITHUB_TOKEN is required for live GitHub API calls");
  }

  const url = new URL(
    path.startsWith("http") ? path : `${cfg.apiBase}${path}`,
  );
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${cfg.token}`,
      "X-GitHub-Api-Version": cfg.apiVersion,
      "User-Agent": "volpay-hackathon",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    // Do not include response body — may contain sensitive fragments.
    throw new GithubApiError(
      res.status,
      path,
      `GitHub API ${res.status} for ${path}`,
    );
  }

  return (await res.json()) as T;
}
