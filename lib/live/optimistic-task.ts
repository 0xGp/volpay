/**
 * Client bridge: create-task → organiser board optimistic pin.
 * Uses sessionStorage so the board can show the new task while /api/tasks reloads.
 */
import type { MockTask } from "@/lib/mock/data";

export const OPTIMISTIC_TASK_KEY = "volpay:optimistic-task";

/**
 * Stores a freshly created task for the organiser board to pick up.
 */
export function stashOptimisticTask(task: MockTask): void {
  try {
    sessionStorage.setItem(OPTIMISTIC_TASK_KEY, JSON.stringify(task));
  } catch {
    // Private mode / quota — board still reloads from API.
  }
}

/**
 * Reads and clears a stashed optimistic task (once).
 */
export function takeOptimisticTask(): MockTask | null {
  try {
    const raw = sessionStorage.getItem(OPTIMISTIC_TASK_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(OPTIMISTIC_TASK_KEY);
    return JSON.parse(raw) as MockTask;
  } catch {
    return null;
  }
}
