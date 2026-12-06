/**
 * Worker-agent capacity: max 2 pickups/day and max 2 unresolved issues.
 * Blocks Take over / claim when either limit is hit.
 */
import { and, eq, gte, ne, or } from "drizzle-orm";
import { taskClaims, tasks } from "@/db/schema";
import { db } from "@/lib/db";

/** Max issues the agent may pick up in one UTC day. */
export const AGENT_MAX_PICKUPS_PER_DAY = 2;

/** Max unresolved issues a worker may hold before claiming more. */
export const AGENT_MAX_UNRESOLVED = 2;

export type AgentCapacityBlockReason =
  | "daily_limit"
  | "unresolved_full"
  | null;

export interface AgentCapacityState {
  /** Accepted/pending claims created since UTC midnight. */
  pickupsToday: number;
  /** Distinct unresolved tasks (pending claims + open assigned work). */
  unresolved: number;
  maxPickupsPerDay: number;
  maxUnresolved: number;
  /** Remaining claim slots after both caps. */
  remaining: number;
  /** Why the agent cannot pick more (null when remaining > 0). */
  blockedReason: AgentCapacityBlockReason;
  /** Human-readable error when blocked. */
  error: string | null;
}

/**
 * UTC start of today for daily pickup counting.
 */
export function utcDayStart(now = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/**
 * Pure capacity math from counts (for tests + getAgentCapacity).
 * Inputs: pickupsToday + unresolved. Outputs: AgentCapacityState.
 */
export function deriveAgentCapacityState(
  pickupsToday: number,
  unresolved: number,
): AgentCapacityState {
  const remainingByDay = Math.max(0, AGENT_MAX_PICKUPS_PER_DAY - pickupsToday);
  const remainingByOpen = Math.max(0, AGENT_MAX_UNRESOLVED - unresolved);
  const remaining = Math.min(remainingByDay, remainingByOpen);

  let blockedReason: AgentCapacityBlockReason = null;
  let error: string | null = null;
  if (unresolved >= AGENT_MAX_UNRESOLVED) {
    blockedReason = "unresolved_full";
    error = `Agent holds ${unresolved} unresolved issues (max ${AGENT_MAX_UNRESOLVED}). Resolve them before picking up more.`;
  } else if (pickupsToday >= AGENT_MAX_PICKUPS_PER_DAY) {
    blockedReason = "daily_limit";
    error = `Agent already picked up ${pickupsToday} issues today (max ${AGENT_MAX_PICKUPS_PER_DAY}/day). Try again tomorrow.`;
  }

  return {
    pickupsToday,
    unresolved,
    maxPickupsPerDay: AGENT_MAX_PICKUPS_PER_DAY,
    maxUnresolved: AGENT_MAX_UNRESOLVED,
    remaining,
    blockedReason,
    error,
  };
}

/**
 * Loads capacity for a worker GitHub login.
 * Inputs: github login. Outputs: AgentCapacityState. Errors: DB throws.
 */
export async function getAgentCapacity(
  githubLogin: string,
): Promise<AgentCapacityState> {
  const login = githubLogin.trim().replace(/^@/, "");
  const dayStart = utcDayStart();

  const [todaysClaims, pendingClaims, openTasks] = await Promise.all([
    db
      .select({ id: taskClaims.id })
      .from(taskClaims)
      .where(
        and(
          eq(taskClaims.workerGithubLogin, login),
          gte(taskClaims.createdAt, dayStart),
          or(
            eq(taskClaims.status, "pending"),
            eq(taskClaims.status, "accepted"),
          ),
        ),
      ),
    db
      .select({ taskId: taskClaims.taskId })
      .from(taskClaims)
      .where(
        and(
          eq(taskClaims.workerGithubLogin, login),
          eq(taskClaims.status, "pending"),
        ),
      ),
    db
      .select({ id: tasks.id })
      .from(tasks)
      .where(
        and(
          eq(tasks.githubLogin, login),
          or(
            eq(tasks.marketStatus, "assigned"),
            eq(tasks.marketStatus, "in_progress"),
            eq(tasks.marketStatus, "reviewing"),
          ),
          ne(tasks.status, "paid"),
          ne(tasks.status, "rejected"),
          ne(tasks.status, "blocked"),
        ),
      ),
  ]);

  const unresolvedKeys = new Set<string>();
  for (const t of openTasks) unresolvedKeys.add(t.id);
  for (const c of pendingClaims) unresolvedKeys.add(c.taskId);

  return deriveAgentCapacityState(todaysClaims.length, unresolvedKeys.size);
}

/**
 * Throws when the worker agent cannot claim another issue.
 * Inputs: github login. Output: capacity when allowed. Errors: capacity Error.
 */
export async function assertAgentCanPickup(
  githubLogin: string,
): Promise<AgentCapacityState> {
  const capacity = await getAgentCapacity(githubLogin);
  if (capacity.remaining <= 0 && capacity.error) {
    throw new Error(capacity.error);
  }
  return capacity;
}
