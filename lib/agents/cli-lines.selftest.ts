/**
 * Self-test: agent CLI line builder.
 */
import {
  buildAgentCliLines,
  formatCliClock,
  isAgentCliNotification,
} from "@/lib/agents/cli-lines";
import type { MockNotification } from "@/lib/mock/data";

let passed = 0;
let failed = 0;

/**
 * Asserts a condition and prints PASS/FAIL.
 */
function check(label: string, ok: boolean) {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

const note = (partial: Partial<MockNotification> & Pick<MockNotification, "id" | "kind" | "title">): MockNotification => ({
  at: partial.at ?? "2026-12-06T11:00:00.000Z",
  body: partial.body ?? "detail",
  read: partial.read ?? false,
  ...partial,
});

check(
  "assignment notes are not worker CLI activity",
  !isAgentCliNotification(
    note({ id: "1", kind: "assignment", title: "Assigned" }),
    "worker",
  ),
);
check(
  "assignment notes are organiser CLI activity",
  isAgentCliNotification(
    note({ id: "1b", kind: "assignment", title: "Claim accepted" }),
    "organiser",
  ),
);
check(
  "agent notes are CLI activity",
  isAgentCliNotification(note({ id: "2", kind: "agent", title: "Claimed" }), "worker"),
);
check("clock formats", formatCliClock("2026-12-06T11:05:00.000Z").includes(":"));

const off = buildAgentCliLines({
  role: "worker",
  agentOn: false,
  notifications: [],
});
check("off shows prompt", off.some((l) => l.text.startsWith("$ volpay worker-agent")));
check("off shows turn-on hint", off.some((l) => l.text.includes("agent off")));

const on = buildAgentCliLines({
  role: "organiser",
  agentOn: true,
  notifications: [
    note({
      id: "a",
      kind: "proof",
      title: "Agent saved merged PR",
      body: "PR #3 · abcdef12…",
      at: "2026-12-06T12:01:00.000Z",
    }),
  ],
  modeHints: ["payout on"],
});
check("on shows status", on.some((l) => l.text.includes("on · payout on")));
check("on shows activity", on.some((l) => l.text.includes("Agent saved merged PR")));
check("on ends with cursor", on[on.length - 1]?.text === "$ _");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
