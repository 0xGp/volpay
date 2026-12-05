/**
 * Self-test: GitHub hard facts + issue parse + fixture mode (no network).
 * Run: npx --yes tsx lib/github/github.selftest.ts
 */
import { ensForGithubLogin, hitsToAssignable } from "./assign-map";
import { getGithubOAuthConfig } from "./oauth";
import { payeeEnsFromGithubLogin } from "./org-ens";
import {
  checkGithubHardFactsFromSnapshot,
  extractLinkedIssuesFromBody,
  getGithubConfig,
  getPullSnapshotFromFixture,
  isGithubLive,
  parseRepoFullName,
  searchGithubUsers,
  verifyGithubHardFacts,
} from "./index";

let passed = 0;
let failed = 0;

/**
 * Asserts a condition and prints a line.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

const parsed = parseRepoFullName("0xGp/volpay");
check("parseRepoFullName owner", parsed.owner === "0xGp");
check("parseRepoFullName name", parsed.name === "volpay");

const issues = extractLinkedIssuesFromBody("Fixes #12 and Closes #9 — see also #12");
check("extract Fixes #12", issues.includes("#12"));
check("extract Closes #9", issues.includes("#9"));
check("extract dedupes #12", issues.filter((i) => i === "#12").length === 1);

const snap = getPullSnapshotFromFixture("0xGp/volpay", 42);
check("fixture PR 42 exists", snap !== null);
check("fixture PR 42 merged", snap?.merged === true);
check("fixture author tunde-dev", snap?.authorLogin === "tunde-dev");
check("fixture linked #12", Boolean(snap?.linkedIssues.includes("#12")));

const receipt = {
  taskId: "tsk_02",
  workerEns: "tunde-dev.volpay.eth",
  repo: "0xGp/volpay",
  prNumber: 42,
  mergeCommitSha: "a1b2c3d4e5f6789012345678901234567890abcd",
  issue: "#12",
};
const task = {
  id: "tsk_02",
  repo: "0xGp/volpay",
  issue: "#12",
  workerEns: "tunde-dev.volpay.eth",
  status: "submitted" as const,
};

const facts = checkGithubHardFactsFromSnapshot(receipt, task, snap);
check("all hard facts pass on fixture PR 42", facts.every((f) => f.ok));

void (async () => {
  // Force fixture path regardless of local GITHUB_TOKEN.
  const result = await verifyGithubHardFacts(receipt, task, { forceFixture: true });
  check("verifyGithubHardFacts forceFixture source", result.source === "fixture");
  check("verifyGithubHardFacts forceFixture all pass", result.allHardFactsPass);

  const users = await searchGithubUsers("tunde");
  check("fixture user search finds tunde", users.some((u) => u.login === "tunde-dev"));

  const cfg = getGithubConfig();
  check("config has default owner", cfg.defaultOwner.length > 0);
  // Live flag is env-dependent — only assert boolean type behaviour.
  check("isGithubLive returns boolean", typeof isGithubLive() === "boolean");

  check(
    "ensForGithubLogin auto from GitHub login",
    ensForGithubLogin("tunde-dev") === "tunde-dev.volpay.eth",
  );
  check(
    "payeeEnsFromGithubLogin uses org parent",
    payeeEnsFromGithubLogin("octocat", "volpay.eth") === "octocat.volpay.eth",
  );
  const mapped = hitsToAssignable([
    {
      login: "tunde-dev",
      displayName: "Tunde",
      avatarUrl: "/avatars/tunde.svg",
      htmlUrl: "https://github.com/tunde-dev",
    },
  ]);
  check("hitsToAssignable auto ENS", mapped[0]?.workerEns === "tunde-dev.volpay.eth");
  check(
    "OAuth reports configured boolean",
    typeof getGithubOAuthConfig().configured === "boolean",
  );

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
