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
 * Resolves the bearer token for a request (override → env GITHUB_TOKEN).
 */
function resolveToken(accessToken?: string): string {
  const token = accessToken?.trim() || getGithubConfig().token;
  if (!token) {
    throw new Error("GitHub token required (organiser OAuth or GITHUB_TOKEN)");
  }
  return token;
}

/**
 * GET a GitHub REST path with Accept + API version headers.
 * Inputs: path (e.g. `/repos/o/r/pulls/1`), optional query, optional accessToken.
 * Outputs: JSON. Errors: GithubApiError on non-2xx.
 */
export async function githubGetJson<T>(
  path: string,
  query?: Record<string, string>,
  accessToken?: string,
): Promise<T> {
  const cfg = getGithubConfig();
  const token = resolveToken(accessToken);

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
      Authorization: `Bearer ${token}`,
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

/**
 * POST JSON to a GitHub REST path.
 * Inputs: path, body, optional accessToken. Outputs: JSON.
 * Errors: GithubApiError on non-2xx.
 */
export async function githubPostJson<T>(
  path: string,
  body: unknown,
  accessToken?: string,
): Promise<T> {
  const cfg = getGithubConfig();
  const token = resolveToken(accessToken);
  const url = path.startsWith("http") ? path : `${cfg.apiBase}${path}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": cfg.apiVersion,
      "User-Agent": "volpay-hackathon",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `GitHub API ${res.status} for ${path}`;
    try {
      const errBody = (await res.json()) as { message?: string };
      if (typeof errBody.message === "string" && errBody.message.trim()) {
        // Safe GitHub message only (no token / request dumps).
        detail = errBody.message.trim().slice(0, 200);
      }
    } catch {
      /* ignore body parse */
    }
    throw new GithubApiError(res.status, path, detail);
  }

  return (await res.json()) as T;
}
