/**
 * Self-test: agent mode env parsing (no DB required).
 */
import { envModeDefaults, isEnvModeOn, isRelaySubmitReady } from "@/lib/agents/modes";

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

check("on parses", isEnvModeOn("on") === true);
check("OFF rejects", isEnvModeOn("OFF") === false);
check("empty rejects", isEnvModeOn(undefined) === false);
check("relayReady is boolean", typeof isRelaySubmitReady() === "boolean");

const prevPay = process.env.PAYOUT_AGENT_MODE;
const prevGuard = process.env.PARTICLE_GUARD_MODE;
process.env.PAYOUT_AGENT_MODE = "on";
process.env.PARTICLE_GUARD_MODE = "off";
const seeded = envModeDefaults();
check("env seed payout on", seeded.payoutAgentOn === true);
check("env seed guard off", seeded.particleGuardOn === false);
process.env.PAYOUT_AGENT_MODE = prevPay;
process.env.PARTICLE_GUARD_MODE = prevGuard;

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
