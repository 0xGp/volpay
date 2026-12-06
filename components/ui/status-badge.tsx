import type {
  AiVerdict,
  ClaimStatus,
  PayoutBadge,
  TaskStatus,
} from "@/lib/mock/data";

const taskStyles: Record<TaskStatus, string> = {
  open: "bg-[#E5F1FF] text-[#1C1C1C]",
  submitted: "bg-[#E5F1FF] text-[#1C1C1C]",
  reviewing: "bg-[#FFF7E5] text-[#2B2B1A]",
  paid: "bg-[#DCFCE7] text-[#15803D]",
  blocked: "bg-[#FCE8E6] text-[#C5221F]",
  rejected: "bg-[#FCE8E6] text-[#C5221F]",
};

const payoutStyles: Record<PayoutBadge, string> = {
  allowed: "bg-[#DCFCE7] text-[#15803D]",
  blocked: "bg-[#FCE8E6] text-[#C5221F]",
  waiting: "bg-[#FFF7E5] text-[#2B2B1A]",
};

const verdictStyles: Record<AiVerdict, string> = {
  pass: "bg-[#DCFCE7] text-[#15803D]",
  fail: "bg-[#FCE8E6] text-[#C5221F]",
  unsure: "bg-[#FFF7E5] text-[#2B2B1A]",
};

const kindStyles: Record<string, string> = {
  ai_verdict: "bg-[#E5F1FF] text-[#1C1C1C]",
  hard_facts: "bg-[#ECFDF5] text-[#15803D]",
  payout: "bg-[#FFF7E5] text-[#2B2B1A]",
  swap: "bg-[#E5F1FF] text-[#1C1C1C]",
  task_created: "bg-[#F1F5F9] text-[#334155]",
};

const basePill =
  "inline-flex min-w-[5.5rem] items-center justify-center whitespace-nowrap rounded-md px-2.5 py-1 text-center text-[12px] font-semibold capitalize";

/** Status pill format aligned with docs/ui/ui/Badge/StatusPill.tsx */
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`${basePill} ${taskStyles[status]}`}>{status}</span>;
}

/** Payout pill format aligned with design-system badge guidelines. */
export function PayoutBadgePill({ badge }: { badge: PayoutBadge }) {
  return <span className={`${basePill} ${payoutStyles[badge]}`}>{badge}</span>;
}

/** AI verdict pill format aligned with design-system badge guidelines. */
export function VerdictBadge({ verdict }: { verdict: AiVerdict }) {
  return <span className={`${basePill} ${verdictStyles[verdict]}`}>{verdict}</span>;
}

export type SubmissionStatus = "pending" | "approved" | "rejected";

const submissionStyles: Record<SubmissionStatus, string> = {
  pending: "bg-[#FFF7E5] text-[#92400E]",
  approved: "bg-[#DCFCE7] text-[#15803D]",
  rejected: "bg-[#FCE8E6] text-[#C5221F]",
};

/** Worker-facing claim labels (accepted → Assigned). */
const claimLabels: Record<ClaimStatus, string> = {
  pending: "Pending",
  accepted: "Assigned",
  rejected: "Declined",
};

const claimStyles: Record<ClaimStatus, string> = {
  pending: "bg-[#FFF7E5] text-[#92400E]",
  accepted: "bg-[#DCFCE7] text-[#15803D]",
  rejected: "bg-[#FCE8E6] text-[#C5221F]",
};

/**
 * Round status pill for a market claim row.
 * Inputs: pending | accepted | rejected. Output: Pending / Assigned / Declined pill.
 * Errors: none (exhaustive on ClaimStatus).
 */
export function ClaimStatusPill({ status }: { status: ClaimStatus }) {
  switch (status) {
    case "pending":
    case "accepted":
    case "rejected":
      return (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${claimStyles[status]}`}
        >
          {claimLabels[status]}
        </span>
      );
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

/**
 * Round status pill for a worker submission row.
 * Inputs: pending, approved, or rejected.
 * Output: a full pill. Errors: none.
 */
export function SubmissionStatusPill({ status }: { status: SubmissionStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold capitalize ${submissionStyles[status]}`}
    >
      {status}
    </span>
  );
}

/**
 * Audit/event kind pill.
 * Inputs: kind string from audit log.
 * Output: colored pill with readable label.
 */
export function KindPill({ kind }: { kind: string }) {
  const style = kindStyles[kind] ?? "bg-[#F1F5F9] text-[#334155]";
  return <span className={`${basePill} ${style}`}>{kind.replace(/_/g, " ")}</span>;
}
