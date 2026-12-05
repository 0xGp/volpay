/**
 * How a GitHub pull request stands for payout.
 * Rejected means cancelled, deleted, or closed without a merge.
 * There is no organiser reject button.
 */

export type PullLife = "merged" | "open" | "rejected";

/**
 * Classifies a pull request for the proof desk.
 * Inputs: whether GitHub still has the PR, its merged flag, and open/closed state.
 * Output: merged, open, or rejected. Errors: none.
 * Deleted (not found) and closed-without-merge are rejected. Only merged can be paid.
 */
export function classifyPullLife(input: {
  found: boolean;
  merged?: boolean;
  state?: "open" | "closed" | null;
}): PullLife {
  if (!input.found) return "rejected";
  if (input.merged) return "merged";
  if (input.state === "closed") return "rejected";
  return "open";
}
