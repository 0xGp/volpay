/**
 * Self-test: board dashboard filters.
 * Run: npx --yes tsx lib/market/board-filter.selftest.ts
 */
import {
  countBoardFilters,
  filterBoardTasks,
  taskMatchesBoardFilter,
} from "./board-filter";
import type { MockTask, MockTaskClaim } from "@/lib/mock/data";

function task(partial: Partial<MockTask> & Pick<MockTask, "id" | "status">): MockTask {
  return {
    title: partial.title ?? partial.id,
    checklist: [],
    bountyUsd: 100,
    proofType: "github_security_pr",
    createdAt: "2026-01-01",
    ...partial,
  };
}

let passed = 0;
let failed = 0;

function check(name: string, ok: boolean) {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name}`);
  }
}

const tasks: MockTask[] = [
  task({ id: "o", status: "open", marketStatus: "listed" }),
  task({
    id: "w",
    status: "open",
    marketStatus: "assigned",
    workerEns: "a.eth",
    agentPhase: "agent_working",
  }),
  task({ id: "s", status: "submitted", marketStatus: "in_progress", workerEns: "b.eth" }),
  task({ id: "r", status: "reviewing", marketStatus: "reviewing", workerEns: "c.eth" }),
  task({ id: "p", status: "paid", marketStatus: "paid", workerEns: "d.eth" }),
  task({ id: "c", status: "open", marketStatus: "claimed" }),
];

const claims: MockTaskClaim[] = [
  {
    id: "cl1",
    taskId: "c",
    workerGithubLogin: "alice",
    workerEns: "alice.eth",
    status: "pending",
    createdAt: "2026-01-01",
  },
];

check("all includes everything", filterBoardTasks(tasks, "all").length === 6);
check("open only open status", filterBoardTasks(tasks, "open").every((t) => t.status === "open"));
check("open count", filterBoardTasks(tasks, "open").length === 3);
check("working includes assigned", taskMatchesBoardFilter("working", tasks[1]!));
check("working includes in_progress", taskMatchesBoardFilter("working", tasks[2]!));
check("submitted filter", filterBoardTasks(tasks, "submitted").map((t) => t.id).join() === "s");
check("review filter", filterBoardTasks(tasks, "review").map((t) => t.id).join() === "r");
check("paid filter", filterBoardTasks(tasks, "paid").map((t) => t.id).join() === "p");
check("claims market claimed", filterBoardTasks(tasks, "claims").some((t) => t.id === "c"));

const counts = countBoardFilters(tasks, claims);
check("claims count from pending", counts.claims === 1);
check("paid count", counts.paid === 1);
check("review count", counts.review === 1);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
