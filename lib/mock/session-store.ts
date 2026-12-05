"use client";

import { useSyncExternalStore } from "react";
import {
  MOCK_WORKER,
  mockGithubAssignableUsers,
  mockNotifications,
  mockOrganiserNotifications,
  mockTasks,
  type MockNotification,
  type MockTask,
  type ProofType,
} from "@/lib/mock/data";

export interface CreateAssignedTaskInput {
  title: string;
  checklist: string[];
  bountyUsd: number;
  proofType: ProofType;
  workerEns: string;
  githubLogin?: string;
  repo?: string;
  issue?: string;
}

export interface MockSessionSnapshot {
  tasks: MockTask[];
  workerNotifications: MockNotification[];
  organiserNotifications: MockNotification[];
  workerGithubConnected: boolean;
  pendingAssignmentCount: number;
  version: number;
}

type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Runtime mock desk state (browser session). Seeds from `data.ts`, then grows
 * when the organiser creates tasks and the worker connects GitHub.
 */
let version = 0;
let tasks: MockTask[] = mockTasks.map((t) => ({ ...t }));
let workerInbox: MockNotification[] = [];
let pendingByGithub: Record<string, MockNotification[]> = {
  [MOCK_WORKER.github.login]: mockNotifications
    .filter((n) => n.kind === "assignment")
    .map((n) => ({ ...n })),
};
let otherWorkerNotes: MockNotification[] = mockNotifications
  .filter((n) => n.kind !== "assignment")
  .map((n) => ({ ...n }));
let organiserInbox: MockNotification[] = mockOrganiserNotifications.map((n) => ({
  ...n,
}));
/** Session starts disconnected so Connect GitHub delivers assignment notifies. */
let workerGithubConnected = false;

/**
 * Notifies React subscribers that mock session state changed.
 */
function emit() {
  version += 1;
  listeners.forEach((l) => l());
}

/**
 * Subscribe to mock session updates (useSyncExternalStore).
 */
export function subscribeMockSession(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Builds a snapshot for React subscription.
 */
export function getMockSessionSnapshot(): MockSessionSnapshot {
  const pending = pendingByGithub[MOCK_WORKER.github.login] ?? [];
  return {
    tasks: [...tasks],
    workerNotifications: getWorkerNotificationsRuntime(),
    organiserNotifications: [...organiserInbox].sort((a, b) =>
      a.at < b.at ? 1 : -1,
    ),
    workerGithubConnected,
    pendingAssignmentCount: pending.length,
    version,
  };
}

/**
 * Server/SSR snapshot (seeds only; no connect yet).
 */
export function getMockSessionServerSnapshot(): MockSessionSnapshot {
  return {
    tasks: mockTasks.map((t) => ({ ...t })),
    workerNotifications: [],
    organiserNotifications: mockOrganiserNotifications.map((n) => ({ ...n })),
    workerGithubConnected: false,
    pendingAssignmentCount: mockNotifications.filter((n) => n.kind === "assignment")
      .length,
    version: 0,
  };
}

/**
 * Hook: re-render when organiser assigns or worker connects GitHub.
 */
export function useMockSession(): MockSessionSnapshot {
  return useSyncExternalStore(
    subscribeMockSession,
    getMockSessionSnapshot,
    getMockSessionServerSnapshot,
  );
}

/**
 * Worker inbox: delivered notes + non-assignment seeds; assignments wait on Connect.
 */
export function getWorkerNotificationsRuntime(): MockNotification[] {
  if (!workerGithubConnected) {
    return [...otherWorkerNotes].sort((a, b) => (a.at < b.at ? 1 : -1));
  }
  return [...workerInbox, ...otherWorkerNotes].sort((a, b) =>
    a.at < b.at ? 1 : -1,
  );
}

/**
 * Unread count for the worker bell (after Connect includes new assignments).
 */
export function unreadWorkerNotificationCountRuntime(): number {
  return getWorkerNotificationsRuntime().filter((n) => !n.read).length;
}

/**
 * Looks up a task in the live mock session (includes organiser-created tasks).
 */
export function getSessionTask(id: string): MockTask | undefined {
  return tasks.find((t) => t.id === id);
}

/**
 * Tasks assigned to a worker ENS from the live session.
 */
export function getSessionTasksForWorker(ens: string): MockTask[] {
  return tasks.filter((t) => t.workerEns === ens);
}

/**
 * GitHub-security tasks for the worker desk.
 */
export function getSessionGithubTasksForWorker(ens: string): MockTask[] {
  return getSessionTasksForWorker(ens).filter(
    (t) => t.proofType === "github_security_pr",
  );
}

/**
 * Whether the demo worker has connected GitHub this session.
 */
export function isWorkerGithubConnected(): boolean {
  return workerGithubConnected;
}

/**
 * Creates an assigned task and queues or delivers an assignment notification.
 * Inputs: create form fields + optional GitHub login for Phase 02 map.
 * Output: the new task. Errors: none (caller validates).
 */
export function createAssignedTask(input: CreateAssignedTaskInput): MockTask {
  const id = `tsk_live_${Date.now().toString(36)}`;
  const createdAt = new Date().toISOString();
  const task: MockTask = {
    id,
    title: input.title.trim(),
    checklist: input.checklist,
    bountyUsd: input.bountyUsd,
    proofType: input.proofType,
    workerEns: input.workerEns,
    status: "open",
    createdAt,
    repo: input.repo,
    issue: input.issue,
    agentPhase:
      input.proofType === "github_security_pr" ? "awaiting_start" : undefined,
  };
  tasks = [task, ...tasks];

  const login =
    input.githubLogin ??
    mockGithubAssignableUsers.find((u) => u.workerEns === input.workerEns)
      ?.login;

  const assignNote: MockNotification = {
    id: `ntf_live_${id}`,
    at: createdAt,
    kind: "assignment",
    title: "New bounty assigned",
    body: `${task.title} · $${task.bountyUsd}${
      task.issue ? ` · ${task.issue}` : ""
    } — start your agent when ready.`,
    taskId: id,
    read: false,
  };

  const isDemoWorker =
    task.workerEns === MOCK_WORKER.ens ||
    login === MOCK_WORKER.github.login;

  if (isDemoWorker) {
    if (workerGithubConnected) {
      workerInbox = [assignNote, ...workerInbox];
    } else if (login) {
      const queue = pendingByGithub[login] ?? [];
      pendingByGithub = {
        ...pendingByGithub,
        [login]: [assignNote, ...queue],
      };
    }
  }

  organiserInbox = [
    {
      id: `ontf_live_${id}`,
      at: createdAt,
      kind: "assignment",
      title: "Bounty posted",
      body: `${task.title} · assigned ${task.workerEns} · $${task.bountyUsd}.`,
      taskId: id,
      read: false,
    },
    ...organiserInbox,
  ];

  emit();
  return task;
}

/**
 * Worker Connect GitHub — delivers pending assignment notifications for the demo login.
 * Output: number of assignment notifies flushed. Errors: none.
 */
export function connectWorkerGithub(): number {
  if (workerGithubConnected) return 0;
  workerGithubConnected = true;
  const login = MOCK_WORKER.github.login;
  const pending = pendingByGithub[login] ?? [];
  workerInbox = [...pending, ...workerInbox];
  pendingByGithub = { ...pendingByGithub, [login]: [] };
  emit();
  return pending.length;
}

/**
 * Disconnect (demo reset of the connect gate). Does not remove tasks.
 */
export function disconnectWorkerGithub(): void {
  workerGithubConnected = false;
  emit();
}
