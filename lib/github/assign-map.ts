/**
 * Maps a GitHub login to org ENSv2 for assign (exclusive mock map until DB).
 */

import {
  exclusiveGithubEnsConflict,
  mockEnsGithubLogins,
  mockGithubAssignableUsers,
  type MockGithubAssignableUser,
} from "@/lib/mock/data";
import type { GithubUserHit } from "@/lib/github/users";

/**
 * Resolves exclusive ENSv2 for a GitHub login from the mock identity map.
 * Inputs: login. Outputs: ens or null when unmapped. Errors: none.
 */
export function ensForGithubLogin(login: string): string | null {
  const known = mockGithubAssignableUsers.find(
    (u) => u.login.toLowerCase() === login.toLowerCase(),
  );
  if (known) return known.workerEns;

  const entry = Object.entries(mockEnsGithubLogins).find(
    ([, gh]) => gh.toLowerCase() === login.toLowerCase(),
  );
  return entry ? entry[0] : null;
}

/**
 * Turns API user hits into assignable rows (ENS when mapped).
 * Unmapped live users get empty workerEns — UI must block save until ENS set.
 */
export function hitsToAssignable(hits: GithubUserHit[]): MockGithubAssignableUser[] {
  return hits.map((hit) => {
    const known = mockGithubAssignableUsers.find(
      (u) => u.login.toLowerCase() === hit.login.toLowerCase(),
    );
    if (known) {
      return { ...known, avatar: hit.avatarUrl || known.avatar };
    }
    return {
      login: hit.login,
      displayName: hit.displayName || hit.login,
      avatar: hit.avatarUrl,
      workerEns: ensForGithubLogin(hit.login) ?? "",
      githubConnected: false,
    };
  });
}

/**
 * Validates exclusive bind for an assignee login + ENS.
 * Re-exports conflict helper for UI.
 */
export function assignConflict(login: string, workerEns: string): string | null {
  if (!workerEns.trim()) {
    return "No org ENSv2 mapped for this GitHub user yet — pick a mapped demo user or set ENS.";
  }
  return exclusiveGithubEnsConflict(login, workerEns);
}
