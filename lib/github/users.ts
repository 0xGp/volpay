/**
 * GitHub user search for organiser assign (Phase 02 live path).
 * Falls back to mock searchable users when not in live mode.
 */

import { isGithubLive } from "@/lib/github/config";
import { GithubApiError, githubGetJson } from "@/lib/github/rest";
import {
  searchMockGithubUsers,
  type MockGithubAssignableUser,
} from "@/lib/mock/data";

export interface GithubUserHit {
  login: string;
  displayName: string;
  avatarUrl: string;
  htmlUrl: string;
}

interface GithubSearchUsersResponse {
  items: Array<{
    login: string;
    avatar_url: string;
    html_url: string;
  }>;
}

interface GithubUserResponse {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
}

/**
 * Maps a mock assignable user into the shared hit shape.
 */
function hitFromMock(user: MockGithubAssignableUser): GithubUserHit {
  return {
    login: user.login,
    displayName: user.displayName,
    avatarUrl: user.avatar,
    htmlUrl: `https://github.com/${user.login}`,
  };
}

/**
 * Searches GitHub users via REST when live; otherwise mock fixtures.
 * Inputs: query string (min 1 char). Outputs: up to 10 hits.
 * Errors: propagates GithubApiError in live mode.
 */
export async function searchGithubUsers(query: string): Promise<GithubUserHit[]> {
  const q = query.trim();
  if (!q) return [];

  if (!isGithubLive()) {
    return searchMockGithubUsers(q).map(hitFromMock);
  }

  const data = await githubGetJson<GithubSearchUsersResponse>(
    "/search/users",
    { q, per_page: "10" },
  );

  return data.items.map((item) => ({
    login: item.login,
    displayName: item.login,
    avatarUrl: item.avatar_url,
    htmlUrl: item.html_url,
  }));
}

/**
 * Fetches a single user profile (live) or mock row.
 * Inputs: login. Outputs: hit or null. Errors: GithubApiError (404 → null).
 */
export async function getGithubUser(login: string): Promise<GithubUserHit | null> {
  const key = login.trim().replace(/^@/, "");
  if (!key) return null;

  if (!isGithubLive()) {
    const hit = searchMockGithubUsers(key).find(
      (u) => u.login.toLowerCase() === key.toLowerCase(),
    );
    return hit ? hitFromMock(hit) : null;
  }

  try {
    const data = await githubGetJson<GithubUserResponse>(`/users/${key}`);
    return {
      login: data.login,
      displayName: data.name ?? data.login,
      avatarUrl: data.avatar_url,
      htmlUrl: data.html_url,
    };
  } catch (err) {
    if (err instanceof GithubApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}
