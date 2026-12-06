/**
 * List GitHub repositories for import (organiser Connect).
 */

import { GithubApiError } from "@/lib/github/rest";
import { MOCK_IMPORTABLE_REPOS } from "@/lib/mock/data";

export interface GithubRepoHit {
  fullName: string;
  defaultBranch: string;
  private: boolean;
  htmlUrl: string;
  description: string | null;
}

interface GithubRepoApiRow {
  full_name: string;
  default_branch: string;
  private: boolean;
  html_url: string;
  description: string | null;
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
  return rows.map((r) => ({
    fullName: r.full_name,
    defaultBranch: r.default_branch || "main",
    private: Boolean(r.private),
    htmlUrl: r.html_url,
    description: r.description,
  }));
}

/**
 * Fixture import list when organiser is not OAuth-connected.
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
