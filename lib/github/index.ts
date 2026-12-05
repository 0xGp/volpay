/**
 * GitHub domain: live REST (when GITHUB_TOKEN set) or fixtures.
 * Hard facts for ADR 008 receipts; user search for Phase 02 assign.
 */

export {
  getGithubConfig,
  isGithubLive,
  parseRepoFullName,
  type GithubConfig,
  type GithubMode,
} from "@/lib/github/config";
export { GithubApiError, githubGetJson } from "@/lib/github/rest";
export {
  extractLinkedIssuesFromBody,
  fetchPullSnapshotLive,
  getPullSnapshot,
  getPullSnapshotFromFixture,
  snapshotFromFixture,
} from "@/lib/github/pulls";
export {
  checkGithubHardFactsFromSnapshot,
  verifyGithubHardFacts,
} from "@/lib/github/hard-facts";
export { getGithubUser, searchGithubUsers, type GithubUserHit } from "@/lib/github/users";
export {
  assignConflict,
  ensForGithubLogin,
  hitsToAssignable,
} from "@/lib/github/assign-map";
export {
  buildGithubAuthorizeUrl,
  exchangeGithubOAuthCode,
  fetchGithubOAuthUser,
  getGithubOAuthConfig,
  type GithubOAuthConfig,
  type GithubOAuthRole,
  type GithubOAuthUser,
} from "@/lib/github/oauth";
export type {
  GithubBoundTask,
  GithubProofReceiptFields,
  GithubPullSnapshot,
  HardFactResult,
} from "@/lib/github/types";
