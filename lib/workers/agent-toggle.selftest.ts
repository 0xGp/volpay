/**
 * Self-test: profile toggle blocks Take over while the dev agent is off.
 * Run: npx --yes tsx lib/workers/agent-toggle.selftest.ts
 */
import { AGENT_OFF_ERROR, workerAgentOffReason } from "./workers";

let passed = 0;
let failed = 0;

/**
 * Records one assertion.
 * Inputs: label and whether it held. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${label}`);
}

check("off blocks", workerAgentOffReason(false) === AGENT_OFF_ERROR);
check("missing blocks", workerAgentOffReason(undefined) === AGENT_OFF_ERROR);
check("null blocks", workerAgentOffReason(null) === AGENT_OFF_ERROR);
check("on allows", workerAgentOffReason(true) === null);

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
