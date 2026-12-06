/**
 * Live payout-agent steps. Pure: no fetch, no chain.
 * The UI animates whatever this returns.
 */
import type { AiVerdict, PayoutBadge } from "@/lib/mock/data";

export type RailTone = "waiting" | "active" | "done" | "stopped";

export type RailOutcome =
  | "watching"
  | "running"
  | "waiting"
  | "held"
  | "blocked"
  | "success";

export interface RailStep {
  id: string;
  title: string;
  detail: string;
  tone: RailTone;
}

export interface PayoutRailInput {
  hasTask: boolean;
  hasProof: boolean;
  factsOk: boolean;
  aiVerdict: AiVerdict | null;
  payeeIsEns: boolean;
  merged: boolean;
  rejected: boolean;
  /** False when this organiser's own deposits do not cover the bounty. */
  fundCovers: boolean;
  payoutBadge: PayoutBadge | null;
  txHash: string | null;
  /** True while the agent request is in flight. */
  signing: boolean;
}

export interface PayoutRail {
  outcome: RailOutcome;
  headline: string;
  steps: RailStep[];
  /** The agent may sign now: proof passed and nothing is on file yet. */
  readyToSign: boolean;
}

/**
 * Picks a step tone from done / failed / current.
 * Inputs: flags. Output: tone. Errors: none.
 */
function tone(done: boolean, failed: boolean, current: boolean): RailTone {
  if (failed) return "stopped";
  if (done) return "done";
  if (current) return "active";
  return "waiting";
}

/**
 * Builds the eight steps a person watches while the payout agent runs.
 * Inputs: task, proof, and payout flags. Output: outcome, headline, and steps.
 * Errors: none.
 */
export function buildPayoutRail(input: PayoutRailInput): PayoutRail {
  /** Ready after receipt + hard facts + ENS + merge — no AI checklist gate. */
  const verified =
    input.hasProof && input.factsOk && input.payeeIsEns && input.merged;
  const held =
    input.rejected ||
    (input.hasProof && !input.factsOk) ||
    (input.hasTask && !input.payeeIsEns) ||
    (input.hasTask && !input.fundCovers);
  const success = input.payoutBadge === "allowed" && Boolean(input.txHash);
  const blocked = input.payoutBadge === "blocked";
  const signed = input.payoutBadge === "waiting" || input.payoutBadge === "allowed" || blocked;
  const readyToSign = verified && !held && !signed && !success && !input.signing;

  let outcome: RailOutcome = "watching";
  if (success) outcome = "success";
  else if (blocked) outcome = "blocked";
  else if (held) outcome = "held";
  else if (signed) outcome = "waiting";
  else if (input.signing || verified) outcome = "running";

  const headline = headlineFor(outcome);
  const currentId = currentStepId(input, outcome);

  const steps: RailStep[] = [
    {
      id: "bounty",
      title: "Bounty is open",
      detail: input.hasTask ? "The agent is watching this bounty." : "Waiting for the bounty.",
      tone: tone(input.hasTask, false, currentId === "bounty"),
    },
    {
      id: "proof",
      title: "Proof submitted",
      detail: input.hasProof
        ? "A signed receipt is on file."
        : "Waiting for the worker to submit proof.",
      tone: tone(input.hasProof, false, currentId === "proof"),
    },
    {
      id: "facts",
      title: "Hard facts",
      detail: !input.hasProof
        ? "Runs after the receipt arrives."
        : input.factsOk
          ? "Merge, receipt, and ENS checks passed."
          : "A hard fact failed. The agent will not sign.",
      tone: tone(input.hasProof && input.factsOk, input.hasProof && !input.factsOk, currentId === "facts"),
    },
    {
      id: "rules",
      title: "Payout rules",
      detail: input.rejected
        ? "The pull request closed without a merge. No payment."
        : !input.fundCovers
          ? "This organiser's own deposit does not cover the bounty. Another organiser's fund is not used."
          : input.payeeIsEns
            ? "Payee is an ENS name. Only this organiser's deposit can pay it."
            : "Payee is not an ENS name. The agent will not request this bounty.",
      tone: tone(
        verified && !input.rejected && input.fundCovers,
        input.rejected || (input.hasTask && !input.payeeIsEns) || (input.hasTask && !input.fundCovers),
        currentId === "rules",
      ),
    },
    {
      id: "agent",
      title: "Payout agent signs",
      detail: input.signing
        ? "The agent is signing the transfer request."
        : signed
          ? "The agent signed. It does not hold the treasury."
          : "The agent signs only after hard facts pass.",
      tone: tone(signed, false, currentId === "agent"),
    },
    {
      id: "particle",
      title: "Bloxchain governance",
      detail: success
        ? "Governed account sent the token."
        : blocked
          ? "Governance reverted. No funds left."
          : input.payoutBadge === "waiting"
            ? "Relay submitted — waiting on ParticleCS Guard."
            : "Layer 4 — ParticleCS allowlist is the only payer.",
      tone: tone(success, blocked, currentId === "particle"),
    },
    {
      id: "confirm",
      title: "Worker agent confirms",
      detail: success
        ? "Successful. Funds are with the worker agent. Payment confirmed."
        : "Confirmation appears only after a Sepolia transaction succeeds.",
      tone: tone(success, false, currentId === "confirm"),
    },
  ];

  return { outcome, headline, steps, readyToSign };
}

/**
 * One-line status for the rail banner.
 * Inputs: outcome. Output: sentence. Errors: none. Unhandled outcomes fail the build.
 */
function headlineFor(outcome: RailOutcome): string {
  switch (outcome) {
    case "watching":
      return "Watching this bounty for a verified proof.";
    case "running":
      return "Proof passed. The payout agent is signing.";
    case "waiting":
      return "The agent signed. ParticleCS has not confirmed the transfer yet.";
    case "held":
      return "Held. A payout rule failed, so the agent will not send funds.";
    case "blocked":
      return "ParticleCS blocked this payout. No funds were sent.";
    case "success":
      return "Successful. Funds sent to the worker agent. Payment confirmed.";
    default: {
      const _exhaustive: never = outcome;
      return _exhaustive;
    }
  }
}

/**
 * Which step should pulse.
 * Inputs: flags and outcome. Output: step id. Errors: none.
 */
function currentStepId(input: PayoutRailInput, outcome: RailOutcome): string {
  switch (outcome) {
    case "success":
      return "confirm";
    case "blocked":
      return "particle";
    case "held":
      if (input.rejected || !input.payeeIsEns || !input.fundCovers) return "rules";
      if (input.hasProof && !input.factsOk) return "facts";
      return "rules";
    case "waiting":
      return "particle";
    case "running":
      return "agent";
    case "watching":
      if (!input.hasTask) return "bounty";
      if (!input.hasProof) return "proof";
      if (!input.factsOk) return "facts";
      return "rules";
    default: {
      const _exhaustive: never = outcome;
      return _exhaustive;
    }
  }
}
