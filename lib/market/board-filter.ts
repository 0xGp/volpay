/**
 * Dashboard board status filters: claims / open / working / submitted / review / paid.
 */
import type { MarketStatus, MockTask, MockTaskClaim, TaskStatus } from "@/lib/mock/data";

export type BoardFilterId =
  | "all"
  | "claims"
  | "open"
  | "working"
  | "submitted"
  | "review"
  | "paid";

export interface BoardFilterOption {
  id: BoardFilterId;
  label: string;
}

/** Filter chips shown on organiser / public dashboards. */
export const BOARD_FILTER_OPTIONS: BoardFilterOption[] = [
  { id: "all", label: "All" },
  { id: "claims", label: "Claims" },
  { id: "open", label: "Open" },
  { id: "working", label: "Working" },
  { id: "submitted", label: "Submitted" },
  { id: "review", label: "Review" },
  { id: "paid", label: "Paid" },
];

const WORKING_MARKET: ReadonlySet<MarketStatus> = new Set([
  "assigned",
  "in_progress",
]);

/**
 * Whether a task matches a dashboard filter (claims handled via claim list).
 * Inputs: filter id + task. Output: true when the task belongs in that view.
 */
export function taskMatchesBoardFilter(
  filter: BoardFilterId,
  task: MockTask,
): boolean {
  switch (filter) {
    case "all":
      return true;
    case "claims":
      return task.marketStatus === "claimed";
    case "open":
      return task.status === "open";
    case "working":
      return (
        WORKING_MARKET.has(task.marketStatus ?? "listed") ||
        task.agentPhase === "agent_working" ||
        task.agentPhase === "awaiting_start" ||
        task.agentPhase === "pr_ready"
      );
    case "submitted":
      return task.status === "submitted";
    case "review":
      return task.status === "reviewing";
    case "paid":
      return task.status === "paid";
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}

/**
 * Filters tasks for the selected dashboard chip.
 * Inputs: tasks + filter. Output: matching tasks (claims filter keeps market claimables).
 */
export function filterBoardTasks(
  tasks: MockTask[],
  filter: BoardFilterId,
): MockTask[] {
  if (filter === "all") return tasks;
  return tasks.filter((t) => taskMatchesBoardFilter(filter, t));
}

/**
 * Counts per filter for chip badges.
 * Inputs: tasks + pending claims. Output: count map keyed by filter id.
 */
export function countBoardFilters(
  tasks: MockTask[],
  pendingClaims: MockTaskClaim[] = [],
): Record<BoardFilterId, number> {
  const claims = pendingClaims.filter((c) => c.status === "pending").length;
  return {
    all: tasks.length,
    claims,
    open: tasks.filter((t) => t.status === "open").length,
    working: tasks.filter((t) => taskMatchesBoardFilter("working", t)).length,
    submitted: tasks.filter((t) => t.status === "submitted").length,
    review: tasks.filter((t) => t.status === "reviewing").length,
    paid: tasks.filter((t) => t.status === "paid").length,
  };
}

/** Status column ids used by lane layouts (maps review → reviewing). */
export function statusForFilterLane(
  filter: Exclude<BoardFilterId, "all" | "claims" | "working">,
): TaskStatus {
  switch (filter) {
    case "open":
      return "open";
    case "submitted":
      return "submitted";
    case "review":
      return "reviewing";
    case "paid":
      return "paid";
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}
