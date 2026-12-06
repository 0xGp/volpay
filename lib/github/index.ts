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
export { GithubApiError, githubGetJson, githubPostJson } from "@/lib/github/rest";
export {
  extractLinkedIssuesFromBody,
  fetchPullSnapshotLive,
  getPullSnapshot,
  getPullSnapshotFromFixture,
  readPullLife,
  snapshotFromFixture,
  watchPullsByAuthor,
  type WatchedPull,
} from "@/lib/github/pulls";
export { classifyPullLife, type PullLife } from "@/lib/github/pull-life";
export {
  checkGithubHardFactsFromSnapshot,
  verifyGithubHardFacts,
} from "@/lib/github/hard-facts";
export { getGithubUser, searchGithubUsers, type GithubUserHit } from "@/lib/github/users";
export {
  assignConflict,
  assignConflictForSave,
  ensForGithubLogin,
  hitsToAssignable,
} from "@/lib/github/assign-map";
export {
  DEFAULT_ORG_ENS_PARENT,
  ensLabelFromGithubLogin,
  getOrgEnsParent,
  payeeEnsFromGithubLogin,
} from "@/lib/github/org-ens";
export {
  buildGithubAuthorizeUrl,
  exchangeGithubOAuthCode,
  fetchGithubOAuthUser,
  getGithubOAuthConfig,
  type GithubOAuthConfig,
  type GithubOAuthRole,
  type GithubOAuthUser,
} from "@/lib/github/oauth";
export {
  buildGithubOauthReturnPath,
  encodeGithubOauthState,
  parseGithubOauthState,
  type ParsedGithubOauthState,
} from "@/lib/github/oauth-state";
export {
  listFixtureImportRepos,
  listReposForAccessToken,
  resolveImportableRepos,
  type GithubRepoHit,
  type ImportReposResult,
} from "@/lib/github/repos";
export {
  githubIssueUrl,
  githubNewPullUrl,
  githubPullUrl,
  githubRepoUrl,
} from "@/lib/github/urls";
export {
  createGithubIssue,
  type CreatedGithubIssue,
} from "@/lib/github/issues";
export type {
  GithubBoundTask,
  GithubProofReceiptFields,
  GithubPullSnapshot,
  HardFactResult,
} from "@/lib/github/types";
