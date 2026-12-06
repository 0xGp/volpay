/**
 * Offline checks for the payout-agent rail.
 * Run: npx --yes tsx lib/payouts/rail.selftest.ts
 */
import { buildPayoutRail, type PayoutRailInput } from "./rail";

let failed = 0;

/**
 * Records one assertion. Inputs: label and result. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    console.log(`PASS  ${label}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${label}`);
}

const base: PayoutRailInput = {
  hasTask: true,
  hasProof: false,
  factsOk: false,
  aiVerdict: null,
  payeeIsEns: true,
  merged: false,
  rejected: false,
  fundCovers: true,
  payoutBadge: null,
  txHash: null,
  signing: false,
};

const watching = buildPayoutRail(base);
check("no proof is watching", watching.outcome === "watching");
check("watching does not sign", watching.readyToSign === false);
check("proof step is active", watching.steps.find((s) => s.id === "proof")?.tone === "active");

const verified: PayoutRailInput = {
  ...base,
  hasProof: true,
  factsOk: true,
  aiVerdict: "pass",
  merged: true,
};
const running = buildPayoutRail(verified);
check("verified proof is running", running.outcome === "running");
check("verified proof is ready to sign", running.readyToSign === true);

const signing = buildPayoutRail({ ...verified, signing: true });
check("in-flight sign is not ready again", signing.readyToSign === false);
check("agent step pulses while signing", signing.steps.find((s) => s.id === "agent")?.tone === "active");

const waiting = buildPayoutRail({ ...verified, payoutBadge: "waiting" });
check("signed request waits on ParticleCS", waiting.outcome === "waiting");
check("waiting headline names ParticleCS", waiting.headline.includes("ParticleCS"));

const success = buildPayoutRail({
  ...verified,
  payoutBadge: "allowed",
  txHash: "0xabc",
});
check("hash plus allowed is success", success.outcome === "success");
check("success says funds sent", success.headline.includes("Funds sent"));
check(
  "worker step is done",
  success.steps.find((s) => s.id === "confirm")?.tone === "done",
);

const blocked = buildPayoutRail({
  ...verified,
  payoutBadge: "blocked",
  txHash: "0xdef",
});
check("blocked is not success", blocked.outcome === "blocked");
check("particle step stops", blocked.steps.find((s) => s.id === "particle")?.tone === "stopped");

const ignoreAi: PayoutRailInput = {
  ...base,
  hasProof: true,
  factsOk: true,
  aiVerdict: "fail",
  merged: true,
};
const ignoreAiRail = buildPayoutRail(ignoreAi);
check("AI fail does not hold when hard facts pass", ignoreAiRail.outcome === "running");
check("AI fail still ready to sign for governance", ignoreAiRail.readyToSign === true);

const factsHeld = buildPayoutRail({
  ...base,
  hasProof: true,
  factsOk: false,
  aiVerdict: "pass",
  merged: true,
});
check("failed hard facts are held", factsHeld.outcome === "held");
check("failed hard facts will not sign", factsHeld.readyToSign === false);

const shortFund = buildPayoutRail({ ...verified, fundCovers: false });
check("a short organiser fund is held", shortFund.outcome === "held");
check("a short fund will not sign", shortFund.readyToSign === false);
check(
  "the rules step names this organiser's deposit",
  shortFund.steps.find((s) => s.id === "rules")?.detail.includes("not used") === true,
);

console.log(failed === 0 ? "rail selftest passed" : `${failed} failed`);
if (failed > 0) process.exit(1);
