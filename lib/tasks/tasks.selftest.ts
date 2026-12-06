/**
 * Self-test: live task create/list against DATABASE_URL.
 * Run: npx --yes tsx lib/tasks/tasks.selftest.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { createLiveTask, getLiveTask, listLiveTasks } from "./tasks";
import { getWorkerByGithubLogin } from "@/lib/workers/workers";
import { submitLiveProof, getLiveProof } from "@/lib/proofs/proofs";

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

  const task = await createLiveTask({
    title: "Selftest live XSS bounty",
    checklist: ["Reproduce", "Patch", "Merged PR"],
    bountyUsd: 99,
    proofType: "github_security_pr",
    githubLogin: "tunde-dev",
    repo: "0xGp/volpay",
    issue: "#12",
  });

  check("createLiveTask returns id", task.id.startsWith("tsk_live_"));
  check("createLiveTask workerEns auto", task.workerEns === "tunde-dev.volpay.eth");
  check("createLiveTask status open", task.status === "open");
  check("createLiveTask market assigned", task.marketStatus === "assigned");

  const market = await createLiveTask({
    title: "Selftest market-only listing",
    checklist: ["Reproduce", "Patch"],
    bountyUsd: 50,
    proofType: "github_security_pr",
    repo: "0xGp/volpay",
    issue: "#13",
    tags: ["cybersecurity"],
  });
  check("market listing no ens", !market.workerEns);
  check("market listing status listed", market.marketStatus === "listed");
  check("market listing tags", market.tags?.[0] === "cybersecurity");

  const worker = await getWorkerByGithubLogin("tunde-dev");
  check("worker identity upserted", Boolean(worker));
  check("worker ens matches", worker?.ensName === "tunde-dev.volpay.eth");

  const listed = await listLiveTasks();
  check("listLiveTasks includes new task", listed.some((t) => t.id === task.id));

  const loaded = await getLiveTask(task.id);
  check("getLiveTask finds task", loaded?.title === "Selftest live XSS bounty");

  const proof = await submitLiveProof({
    taskId: task.id,
    proofType: "github_security_pr",
    receipt: {
      taskId: task.id,
      workerEns: task.workerEns!,
      repo: "0xGp/volpay",
      prNumber: 42,
      mergeCommitSha: "a1b2c3d4e5f6789012345678901234567890abcd",
      issue: "#12",
      signedAt: new Date().toISOString(),
      signature: "0xselftest",
    },
    hardFacts: [{ label: "Selftest fact", ok: true }],
    aiVerdict: "unsure",
    aiReasons: ["Selftest reason"],
  });
  check("submitLiveProof stores", proof.taskId === task.id);
  check("getLiveProof finds", (await getLiveProof(task.id))?.aiVerdict === "unsure");

  const after = await getLiveTask(task.id);
  check("task status reviewing after proof", after?.status === "reviewing");

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
