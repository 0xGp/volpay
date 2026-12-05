/**
 * Maps a GitHub login to org ENSv2 for assign (auto-generated payee + exclusive check).
 */

import {
  exclusiveGithubEnsConflict,
  mockGithubAssignableUsers,
  type MockGithubAssignableUser,
} from "@/lib/mock/data";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import type { GithubUserHit } from "@/lib/github/users";

/**
 * Resolves org ENSv2 payee for a GitHub login (always auto from login + org parent).
 * Inputs: login. Outputs: `{login}.{parent}`. Errors: none.
 */
export function ensForGithubLogin(login: string): string {
  return payeeEnsFromGithubLogin(login);
}

/**
 * Turns API user hits into assignable rows with auto org ENSv2 payee.
 * Payee always uses GitHub login + org parent — never a free-typed ENS.
 */
export function hitsToAssignable(hits: GithubUserHit[]): MockGithubAssignableUser[] {
  return hits.map((hit) => {
    const known = mockGithubAssignableUsers.find(
      (u) => u.login.toLowerCase() === hit.login.toLowerCase(),
    );
    return {
      login: hit.login,
      displayName: hit.displayName || known?.displayName || hit.login,
      avatar: hit.avatarUrl || known?.avatar || "",
      workerEns: payeeEnsFromGithubLogin(hit.login),
      githubConnected: known?.githubConnected ?? false,
    };
  });
}

/**
 * Validates exclusive bind for an assignee login + ENS.
 * Empty ENS is allowed at select time — create-task auto-fills before save.
 */
export function assignConflict(login: string, workerEns: string): string | null {
  if (!workerEns.trim()) return null;
  return exclusiveGithubEnsConflict(login, workerEns);
}

/**
 * Save-time check: ENS required + exclusive map.
 */
export function assignConflictForSave(login: string, workerEns: string): string | null {
  if (!workerEns.trim()) {
    return "Org ENSv2 payee could not be generated for this GitHub user.";
  }
  const expected = payeeEnsFromGithubLogin(login);
  if (workerEns.trim().toLowerCase() !== expected.toLowerCase()) {
    return `Payee must be auto ${expected} (GitHub login + org parent).`;
  }
  return exclusiveGithubEnsConflict(login, workerEns);
}
