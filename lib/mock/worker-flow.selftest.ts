/**
 * Self-test: GitHub-first worker + organiser notify + payouts table helpers.
 * Run: npx --yes tsx lib/mock/worker-flow.selftest.ts
 */
import {
  getGithubTasksForWorker,
  getOrganiserNotifications,
  getPayoutsForWorker,
  MOCK_WORKER,
  MOCK_WORKER_WALLET,
  unreadNotificationCount,
  unreadOrganiserNotificationCount,
  getWorkerNotifications,
} from "./data";

let passed = 0;
let failed = 0;

/**
 * Asserts a condition and prints a line.
 * @param label - check name
 * @param ok - whether the check passed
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

check("MOCK_WORKER is tunde (GitHub path)", MOCK_WORKER.ens === "tunde-dev.volpay.eth");
check("GitHub connected mock", MOCK_WORKER.github.connected === true);
check("Personal ENS is display-only field", MOCK_WORKER.personalEns === "tunde.eth");
check("Wallet allowlisted on ENSv2", MOCK_WORKER_WALLET.ens === MOCK_WORKER.ens);
check("Unread worker notifications exist", unreadNotificationCount() >= 1);
check("Unread organiser notifications exist", unreadOrganiserNotificationCount() >= 1);

const githubTasks = getGithubTasksForWorker(MOCK_WORKER.ens);
check("Worker desk lists GitHub tasks only", githubTasks.length >= 3);
check(
  "Open bounty awaits agent start",
  githubTasks.some((t) => t.id === "tsk_06" && t.agentPhase === "awaiting_start"),
);
check(
  "Worker notifications link to tasks",
  getWorkerNotifications().some((n) => n.taskId === "tsk_09" && n.kind === "assignment"),
);
check(
  "Organiser notifications include proof review",
  getOrganiserNotifications().some((n) => n.taskId === "tsk_02" && n.kind === "proof"),
);

const payouts = getPayoutsForWorker(MOCK_WORKER.ens);
check("Worker payouts table has rows for ENSv2", payouts.length >= 1);
check(
  "Worker payouts exclude foreign payees",
  payouts.every((p) => p.workerEns === MOCK_WORKER.ens),
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
