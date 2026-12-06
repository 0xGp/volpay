/**
 * List GitHub repositories for import (organiser Connect).
 */

import { getGithubConfig } from "@/lib/github/config";
import { GithubApiError } from "@/lib/github/rest";
import { MOCK_IMPORTABLE_REPOS } from "@/lib/mock/data";

export interface GithubRepoHit {
  fullName: string;
  defaultBranch: string;
  private: boolean;
  htmlUrl: string;
  description: string | null;
}

export type ImportReposResult = {
  source: "live" | "fixture";
  repos: GithubRepoHit[];
  login: string | null;
  hint?: string;
};

interface GithubRepoApiRow {
  full_name: string;
  default_branch: string;
  private: boolean;
  html_url: string;
  description: string | null;
}

/**
 * Maps a GitHub REST repo row into the import picker shape.
 */
function mapRepoRow(r: GithubRepoApiRow): GithubRepoHit {
  return {
    fullName: r.full_name,
    defaultBranch: r.default_branch || "main",
    private: Boolean(r.private),
    htmlUrl: r.html_url,
    description: r.description,
  };
}

/**
 * Lists repos for an authenticated user (owner + org membership).
 * Inputs: OAuth user access token. Outputs: normalized repo rows (max 100).
 * Errors: GithubApiError / network.
 */
export async function listReposForAccessToken(
  accessToken: string,
): Promise<GithubRepoHit[]> {
  const url = new URL("https://api.github.com/user/repos");
  url.searchParams.set("per_page", "100");
  url.searchParams.set("sort", "updated");
  url.searchParams.set("direction", "desc");
  // Use affiliation only — GitHub rejects type+affiliation together (422).
  url.searchParams.set("affiliation", "owner,organization_member,collaborator");

  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "volpay-hackathon",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new GithubApiError(res.status, "/user/repos", `GitHub API ${res.status}`);
  }

  const rows = (await res.json()) as GithubRepoApiRow[];
  return rows.map(mapRepoRow);
}

/**
 * Fixture import list when live GitHub listing is unavailable.
 */
export function listFixtureImportRepos(): GithubRepoHit[] {
  return MOCK_IMPORTABLE_REPOS.map((r) => ({
    fullName: r.fullName,
    defaultBranch: r.defaultBranch,
    private: false,
    htmlUrl: `https://github.com/${r.fullName}`,
    description: null,
  }));
}

/**
 * Merges repo lists by full name (first wins).
 */
function mergeRepos(...lists: GithubRepoHit[][]): GithubRepoHit[] {
  const seen = new Set<string>();
  const out: GithubRepoHit[] = [];
  for (const list of lists) {
    for (const repo of list) {
      const key = repo.fullName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(repo);
    }
  }
  return out;
}

/**
 * Resolves the importable repo list for the create-task picker.
 * Prefer organiser OAuth; fall back to GITHUB_TOKEN. No fixture/seeded repos —
 * paste owner/name when the live list is empty.
 * Inputs: optional OAuth token + login. Output: source + repos. Errors: none (falls back).
 */
export async function resolveImportableRepos(input: {
  oauthToken?: string | null;
  login?: string | null;
}): Promise<ImportReposResult> {
  const login = input.login?.trim() || null;
  const oauth = input.oauthToken?.trim() || null;
  const cfg = getGithubConfig();

  let oauthRepos: GithubRepoHit[] = [];
  if (oauth) {
    try {
      oauthRepos = await listReposForAccessToken(oauth);
    } catch (err) {
      console.error(
        "[github/repos] oauth list failed",
        err instanceof GithubApiError ? err.status : "unknown",
      );
    }
  }

  let tokenRepos: GithubRepoHit[] = [];
  if (oauthRepos.length === 0 && cfg.token) {
    try {
      tokenRepos = await listReposForAccessToken(cfg.token);
    } catch (err) {
      console.error(
        "[github/repos] GITHUB_TOKEN list failed",
        err instanceof GithubApiError ? err.status : "unknown",
      );
    }
  }

  const live = mergeRepos(oauthRepos, tokenRepos);
  if (live.length > 0) {
    return {
      source: "live",
      repos: live,
      login,
      hint:
        oauthRepos.length === 0 && tokenRepos.length > 0
          ? "Listed with server GITHUB_TOKEN (organiser OAuth returned no repos)"
          : undefined,
    };
  }

  return {
    source: "live",
    repos: [],
    login,
    hint: oauth
      ? "No repos returned for this GitHub token. Paste owner/name below, or reconnect with repo scope."
      : "Connect GitHub as organiser to list your repos, or paste owner/name below.",
  };
}
