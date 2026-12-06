/**
 * Pure payout-agent decision for a submitted or recorded proof.
 * Does not talk to the chain or the database.
 */
import type { PullLife } from "@/lib/github/pull-life";
import type { AiVerdict, PayoutBadge, ProofType, TaskStatus } from "@/lib/mock/data";

const SHA_RE = /^[0-9a-f]{40}$/;

export interface DecideAgentPayoutInput {
  taskStatus: TaskStatus;
  proofType: ProofType;
  /** SHA on the signed receipt, when the worker has signed. */
  receiptMergeSha: string | null;
  /** SHA saved when the worker recorded the merged PR. */
  recordedMergeSha: string | null;
  hardFactsOk: boolean;
  hasProof: boolean;
  aiVerdict: AiVerdict | null;
  /** False when the payee is a raw address rather than an ENSv2 name. */
  payeeIsEns: boolean;
  /** True only when the Bloxchain account and Sepolia RPC are configured. */
  chainReady: boolean;
  alreadySettled: boolean;
  amountUsd: number;
  /** Listing organiser. Empty means the bounty cannot be paid from anyone's fund. */
  organiserEns: string | null;
  /** Deposited minus already reserved for this organiser only. */
  organiserAvailableUsd: number;
  /**
   * Live pull request life. GitHub payouts require `merged`.
   * `rejected` is cancelled, deleted, or closed with no merge. `open` has no merge yet.
   */
  pullLife?: PullLife | null;
}

export type AgentPayoutDecision =
  | { outcome: "refuse"; error: string }
  | {
      outcome: "queue" | "block";
      badge: PayoutBadge;
      taskStatus: TaskStatus;
      mergeCommitSha: string | null;
      reason: string;
    };

/**
 * Normalises a merge commit hash to lowercase hex, or null when it is not 40 hex chars.
 * Inputs: raw SHA string. Output: lowercase SHA or null. Errors: none.
 */
export function normaliseMergeSha(value: string | null | undefined): string | null {
  const sha = value?.trim().toLowerCase() ?? "";
  return SHA_RE.test(sha) ? sha : null;
}

/**
 * Picks the merge commit the organiser should see.
 * Receipt SHA wins. The recorded PR SHA is used when the worker has not signed yet.
 * Inputs: optional receipt and task SHAs. Output: one SHA or null. Errors: none.
 */
export function reviewMergeSha(input: {
  receiptMergeSha?: string | null;
  recordedMergeSha?: string | null;
}): string | null {
  return (
    normaliseMergeSha(input.receiptMergeSha) ??
    normaliseMergeSha(input.recordedMergeSha)
  );
}

/**
 * Decides whether the payout agent may request this bounty.
 * Inputs: task, proof, and chain-readiness flags. Output: refuse, queue, or block.
 * Errors: none — refusal is a result, not a throw.
 * A queued request is not a paid payout. Paid requires a confirmed chain tx.
 */
export function decideAgentPayout(input: DecideAgentPayoutInput): AgentPayoutDecision {
  if (input.alreadySettled || input.taskStatus === "paid") {
    return { outcome: "refuse", error: "This bounty is already paid" };
  }
  if (input.proofType === "github_security_pr" && input.pullLife !== "merged") {
    if (input.pullLife === "rejected") {
      return {
        outcome: "refuse",
        error:
          "This pull request was cancelled, deleted, or closed without a merge. No merge commit and no payment.",
      };
    }
    if (input.pullLife === "open") {
      return {
        outcome: "refuse",
        error: "No merge commit yet. The payout agent pays only after the pull request is merged.",
      };
    }
    return {
      outcome: "refuse",
      error: "No confirmed merge commit. No payment.",
    };
  }
  if (input.taskStatus === "rejected") {
    return {
      outcome: "refuse",
      error: "This pull request was closed without a merge. No payment.",
    };
  }

  const receiptSha = normaliseMergeSha(input.receiptMergeSha);
  const recordedSha = normaliseMergeSha(input.recordedMergeSha);
  if (receiptSha && recordedSha && receiptSha !== recordedSha) {
    return {
      outcome: "refuse",
      error: "Merge commit hash does not match the recorded pull request",
    };
  }
  const mergeCommitSha = receiptSha ?? recordedSha;

  if (input.proofType === "github_security_pr" && !mergeCommitSha) {
    return {
      outcome: "refuse",
      error: "The proof has no merge commit hash yet",
    };
  }
  if (input.proofType === "signed_check_in" && !input.hasProof) {
    return { outcome: "refuse", error: "No check-in proof has been submitted" };
  }
  if (input.hasProof && !input.hardFactsOk) {
    return { outcome: "refuse", error: "Hard facts failed — no payout" };
  }
  /** AI checklist is not a money gate — hard facts + ENS + Bloxchain governance only. */
  if (!input.payeeIsEns) {
    return {
      outcome: "block",
      badge: "blocked",
      taskStatus: "blocked",
      mergeCommitSha,
      reason: "Payee is not an ENSv2 name. The payout agent will not request this bounty.",
    };
  }

  const organiserEns = input.organiserEns?.trim().toLowerCase() ?? "";
  if (!organiserEns.includes(".")) {
    return {
      outcome: "refuse",
      error: "This bounty is not tied to an organiser fund.",
    };
  }
  if (input.organiserAvailableUsd < input.amountUsd) {
    return {
      outcome: "refuse",
      error: `This organiser's fund does not cover $${input.amountUsd}. Another organiser's deposit is not used.`,
    };
  }

  const chainNote = input.chainReady
    ? "Payout agent and Particle Guard are on. The relay will submit; this row is not marked paid until a Sepolia hash confirms."
    : "Live submit is off (Settings toggles or missing relay keys), so this stays waiting — not marked paid.";
  const proofNote =
    input.proofType === "github_security_pr"
      ? input.hasProof
        ? `Signed receipt is on file for merge ${mergeCommitSha}.`
        : `Recorded merge commit ${mergeCommitSha} is on the task. Signed receipt is not on file yet.`
      : "Signed check-in is on file.";

  return {
    outcome: "queue",
    badge: "waiting",
    taskStatus: "reviewing",
    mergeCommitSha,
    reason: `Payout agent requested $${input.amountUsd} for ${input.proofType === "github_security_pr" ? `merge ${mergeCommitSha}` : "the check-in"} from ${organiserEns} only. ${proofNote} ${chainNote}`,
  };
}
