/**
 * Self-test: create-task assign → Connect GitHub → assignment notify delivered.
 * Run: npx --yes tsx lib/mock/session-store.selftest.ts
 */
import { MOCK_WORKER } from "./data";
import {
  connectWorkerGithub,
  createAssignedTask,
  disconnectWorkerGithub,
  getMockSessionSnapshot,
  getSessionTask,
  getWorkerNotificationsRuntime,
  isWorkerGithubConnected,
} from "./session-store";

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

disconnectWorkerGithub();
check("Session starts with GitHub disconnected", isWorkerGithubConnected() === false);

const beforeAssign = getWorkerNotificationsRuntime().filter((n) => n.kind === "assignment")
  .length;
check("Assignments hidden before Connect", beforeAssign === 0);

const task = createAssignedTask({
  title: "Selftest XSS bounty",
  checklist: ["Reproduce", "Patch", "Open PR"],
  bountyUsd: 250,
  proofType: "github_security_pr",
  workerEns: MOCK_WORKER.ens,
  githubLogin: MOCK_WORKER.github.login,
  repo: "0xGp/volpay",
  issue: "#99",
});

check("Created task is in session", getSessionTask(task.id)?.title === "Selftest XSS bounty");
check(
  "Pending count after assign (disconnected)",
  getMockSessionSnapshot().pendingAssignmentCount >= 1,
);
check(
  "Bell still empty until Connect",
  getWorkerNotificationsRuntime().every((n) => n.kind !== "assignment" || n.taskId !== task.id),
);

const delivered = connectWorkerGithub();
check("Connect returns delivered count >= 1", delivered >= 1);
check("GitHub connected after Connect", isWorkerGithubConnected() === true);
check(
  "Assignment notify in worker inbox",
  getWorkerNotificationsRuntime().some(
    (n) => n.taskId === task.id && n.kind === "assignment" && n.read === false,
  ),
);
check(
  "Worker desk can proceed on live task",
  getMockSessionSnapshot().tasks.some(
    (t) => t.id === task.id && t.workerEns === MOCK_WORKER.ens && t.status === "open",
  ),
);

const snap = getMockSessionSnapshot();
check(
  "Organiser sees posted notify",
  snap.organiserNotifications.some((n) => n.taskId === task.id && n.kind === "assignment"),
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
