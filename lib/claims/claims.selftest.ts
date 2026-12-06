/**
 * Self-test: market list → claim → assign against DATABASE_URL.
 * Run: npx --yes tsx lib/claims/claims.selftest.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { acceptClaim, createTaskClaim, listClaimsForTask } from "./claims";
import { createLiveTask, getLiveTask } from "@/lib/tasks/tasks";

let passed = 0;
let failed = 0;

function check(label: string, ok: boolean): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

void (async () => {
  if (!process.env.DATABASE_URL) {
    console.error("SKIP  DATABASE_URL not set");
    process.exit(1);
  }

  const listed = await createLiveTask({
    title: "Selftest market XSS listing",
    checklist: ["Reproduce", "Patch", "Merged PR"],
    bountyUsd: 77,
    proofType: "github_security_pr",
    repo: "0xGp/volpay",
    issue: "#99",
    tags: ["cybersecurity", "software"],
  });
  check("listed has tags", listed.tags?.includes("cybersecurity") === true);

  check("listed task has no workerEns", !listed.workerEns);
  check("listed marketStatus", listed.marketStatus === "listed");

  const claim = await createTaskClaim({
    taskId: listed.id,
    githubLogin: "market-selftest-worker",
    skillsSnapshot: "XSS, selftest",
  });
  check("claim pending", claim.status === "pending");
  check("claim ens auto", claim.workerEns === "market-selftest-worker.volpay.eth");

  const claims = await listClaimsForTask(listed.id);
  check("list claims includes", claims.some((c) => c.id === claim.id));

  const afterList = await getLiveTask(listed.id);
  check("task market claimed", afterList?.marketStatus === "claimed");

  const { task } = await acceptClaim(claim.id);
  check("assign sets workerEns", task.workerEns === "market-selftest-worker.volpay.eth");
  check("assign marketStatus", task.marketStatus === "assigned");
  check("assign githubLogin", task.githubLogin === "market-selftest-worker");

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
