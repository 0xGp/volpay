"use client";

import { useSyncExternalStore } from "react";
import {
  MOCK_WORKER,
  mockGithubAssignableUsers,
  type MockNotification,
  type MockProof,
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

/** Live or mock GitHub identity shown in chrome after Connect. */
export interface ConnectedGithubProfile {
  login: string;
  displayName: string;
  avatarUrl: string;
}

export interface MockSessionSnapshot {
  tasks: MockTask[];
  proofs: Record<string, MockProof>;
  workerNotifications: MockNotification[];
  organiserNotifications: MockNotification[];
  workerGithubConnected: boolean;
  organiserGithubConnected: boolean;
  workerGithub: ConnectedGithubProfile | null;
  organiserGithub: ConnectedGithubProfile | null;
  pendingAssignmentCount: number;
  version: number;
}

type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Browser session chrome (GitHub connect flags). Task boards read Postgres only —
 * this store no longer seeds mockTasks.
 */
let version = 0;
let tasks: MockTask[] = [];
let proofs: Record<string, MockProof> = {};
let workerInbox: MockNotification[] = [];
let pendingByGithub: Record<string, MockNotification[]> = {};
let otherWorkerNotes: MockNotification[] = [];
let organiserInbox: MockNotification[] = [];
/** Session starts disconnected so Connect GitHub delivers assignment notifies. */
let workerGithubConnected = false;
let organiserGithubConnected = false;
let workerGithub: ConnectedGithubProfile | null = null;
let organiserGithub: ConnectedGithubProfile | null = null;

/** Cached client snapshot — must be referentially stable between emits. */
let cachedSnapshot: MockSessionSnapshot | null = null;
let cachedSnapshotVersion = -1;

const STORAGE_KEY = "volpay.mock.session.v1";
let hydratedFromStorage = false;

/**
 * Restores live tasks/proofs from localStorage once on the client.
 */
function hydrateFromStorage(): void {
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw) as {
      tasks?: MockTask[];
      proofs?: Record<string, MockProof>;
    };
    if (Array.isArray(data.tasks) && data.tasks.length > 0) {
      tasks = data.tasks;
    }
    if (data.proofs && typeof data.proofs === "object") {
      proofs = { ...data.proofs };
    }
  } catch {
    // Corrupt storage — keep in-memory seeds.
  }
}

/**
 * Persists live tasks + proofs so `tsk_live_*` review URLs survive refresh.
 */
function persistToStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ tasks, proofs }),
    );
  } catch {
    // Quota / private mode — ignore.
  }
}

/** Stable SSR snapshot for useSyncExternalStore (never rebuild). */
const serverSnapshot: MockSessionSnapshot = {
  tasks: [],
  proofs: {},
  workerNotifications: [],
  organiserNotifications: [],
  workerGithubConnected: false,
  organiserGithubConnected: false,
  workerGithub: null,
  organiserGithub: null,
  pendingAssignmentCount: 0,
  version: 0,
};

/**
 * Builds a default profile from the mock worker when OAuth did not supply one.
 */
function defaultWorkerProfile(): ConnectedGithubProfile {
  return {
    login: MOCK_WORKER.github.login,
    displayName: MOCK_WORKER.name,
    avatarUrl: `https://github.com/${MOCK_WORKER.github.login}.png`,
  };
}

/**
 * Notifies React subscribers that mock session state changed.
 */
function emit() {
  version += 1;
  cachedSnapshot = null;
  persistToStorage();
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
 * Builds (or returns cached) snapshot for React subscription.
 * Must return the same object reference until `emit()` invalidates it.
 */
export function getMockSessionSnapshot(): MockSessionSnapshot {
  hydrateFromStorage();
  if (cachedSnapshot && cachedSnapshotVersion === version) {
    return cachedSnapshot;
  }
  const pending = pendingByGithub[MOCK_WORKER.github.login] ?? [];
  cachedSnapshot = {
    tasks: [...tasks],
    proofs: { ...proofs },
    workerNotifications: getWorkerNotificationsRuntime(),
    organiserNotifications: [...organiserInbox].sort((a, b) =>
      a.at < b.at ? 1 : -1,
    ),
    workerGithubConnected,
    organiserGithubConnected,
    workerGithub,
    organiserGithub,
    pendingAssignmentCount: pending.length,
    version,
  };
  cachedSnapshotVersion = version;
  return cachedSnapshot;
}

/**
 * Server/SSR snapshot (seeds only; no connect yet). Cached constant.
 */
export function getMockSessionServerSnapshot(): MockSessionSnapshot {
  return serverSnapshot;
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
 * Marks every in-memory desk note read for one role.
 * Inputs: Organiser or Worker. Output: none. Errors: none.
 */
export function markAllSessionNotificationsRead(role: "Organiser" | "Worker"): void {
  const lists =
    role === "Worker"
      ? [workerInbox, otherWorkerNotes, ...Object.values(pendingByGithub)]
      : [organiserInbox];
  for (const list of lists) {
    for (const note of list) {
      note.read = true;
    }
  }
  emit();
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
 * Looks up a submitted proof in the live mock session (seeded + worker submits).
 */
export function getSessionProof(id: string): MockProof | undefined {
  return proofs[id];
}

/**
 * Stores a worker proof submission and marks the task reviewing.
 * Inputs: full MockProof. Output: void. Errors: none (overwrites same taskId).
 */
export function registerSessionProof(proof: MockProof): void {
  proofs = { ...proofs, [proof.taskId]: proof };
  tasks = tasks.map((t) =>
    t.id === proof.taskId
      ? {
          ...t,
          status: "reviewing",
          agentPhase:
            t.proofType === "github_security_pr" ? "proof_submitted" : t.agentPhase,
        }
      : t,
  );
  organiserInbox = [
    {
      id: `ontf_proof_${proof.taskId}_${Date.now().toString(36)}`,
      at: proof.submittedAt,
      kind: "proof",
      title: "Proof needs review",
      body: `Receipt submitted for ${proof.taskId} · AI ${proof.aiVerdict}.`,
      taskId: proof.taskId,
      read: false,
    },
    ...organiserInbox,
  ];
  emit();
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
 * Worker Connect GitHub — sets profile and delivers pending assignment notifications.
 * Inputs: optional live OAuth profile (login / name / avatar). Outputs: notifies flushed.
 */
export function connectWorkerGithub(profile?: ConnectedGithubProfile): number {
  const next = profile ?? workerGithub ?? defaultWorkerProfile();
  workerGithub = next;
  const already = workerGithubConnected;
  workerGithubConnected = true;

  const demoLogin = MOCK_WORKER.github.login;
  const pendingDemo = pendingByGithub[demoLogin] ?? [];
  const pendingLive =
    next.login !== demoLogin ? (pendingByGithub[next.login] ?? []) : [];
  const pending = [...pendingLive, ...pendingDemo];
  workerInbox = [...pending, ...workerInbox];
  pendingByGithub = {
    ...pendingByGithub,
    [demoLogin]: [],
    [next.login]: [],
  };
  emit();
  return already ? 0 : pending.length;
}

/**
 * Organiser Connect GitHub — stores live or mock org profile for chrome.
 */
export function connectOrganiserGithub(profile?: ConnectedGithubProfile): void {
  organiserGithubConnected = true;
  organiserGithub =
    profile ??
    organiserGithub ?? {
      login: "0xGp",
      displayName: "0xGp",
      avatarUrl: "https://github.com/0xGp.png",
    };
  emit();
}

/**
 * Applies a profile without flipping connect (e.g. refresh from /api/github/me).
 */
export function setGithubProfile(
  role: "worker" | "organiser",
  profile: ConnectedGithubProfile,
): void {
  if (role === "worker") {
    workerGithub = profile;
    workerGithubConnected = true;
  } else {
    organiserGithub = profile;
    organiserGithubConnected = true;
  }
  emit();
}

/**
 * Disconnect (demo reset of the connect gate). Does not remove tasks.
 */
export function disconnectWorkerGithub(): void {
  workerGithubConnected = false;
  workerGithub = null;
  emit();
}

/**
 * Clears organiser GitHub chrome after logout.
 * Inputs: none. Output: none. Errors: none.
 */
export function disconnectOrganiserGithub(): void {
  organiserGithubConnected = false;
  organiserGithub = null;
  emit();
}

/**
 * Clears GitHub chrome for the active desk role.
 * Inputs: worker or organiser. Output: none. Errors: none.
 */
export function disconnectGithub(role: "worker" | "organiser"): void {
  if (role === "worker") {
    disconnectWorkerGithub();
    return;
  }
  disconnectOrganiserGithub();
}
