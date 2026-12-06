/**
 * Self-test: agent capacity rules (no DB).
 * Run: npx --yes tsx lib/claims/capacity.selftest.ts
 */
import {
  AGENT_MAX_PICKUPS_PER_DAY,
  AGENT_MAX_UNRESOLVED,
  deriveAgentCapacityState,
  utcDayStart,
} from "./capacity";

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

const open = deriveAgentCapacityState(0, 0);
check("empty allows 2", open.remaining === 2 && open.blockedReason === null);

const oneOpen = deriveAgentCapacityState(1, 1);
check("one slot left", oneOpen.remaining === 1);

const fullOpen = deriveAgentCapacityState(1, 2);
check(
  "unresolved full blocks",
  fullOpen.remaining === 0 && fullOpen.blockedReason === "unresolved_full",
);
check(
  "unresolved error text",
  Boolean(fullOpen.error?.includes("unresolved")),
);

const daily = deriveAgentCapacityState(2, 0);
check(
  "daily limit blocks",
  daily.remaining === 0 && daily.blockedReason === "daily_limit",
);
check("daily error text", Boolean(daily.error?.includes("today")));

check("max constants are 2", AGENT_MAX_PICKUPS_PER_DAY === 2 && AGENT_MAX_UNRESOLVED === 2);

const start = utcDayStart(new Date("2026-12-06T15:00:00.000Z"));
check(
  "utc day start",
  start.toISOString() === "2026-12-06T00:00:00.000Z",
);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
