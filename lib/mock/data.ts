/**
 * Mock domain data for the UI-first demo.
 * Replace with Drizzle / API once backend is wired.
 */

export type ProofType = "signed_check_in" | "github_security_pr";

export type TaskStatus =
  | "open"
  | "submitted"
  | "reviewing"
  | "paid"
  | "blocked"
  | "rejected";

export type AiVerdict = "pass" | "fail" | "unsure";

export type PayoutBadge = "allowed" | "blocked" | "waiting";

/** Worker coding-agent phase on an assigned GitHub bounty (UI-first). */
export type AgentWorkPhase =
  | "awaiting_start"
  | "agent_working"
  | "pr_ready"
  | "proof_submitted"
  | "paid";

/** Market board lifecycle (matching). Pay still needs assigned ENS. */
export type MarketStatus =
  | "listed"
  | "claimed"
  | "assigned"
  | "in_progress"
  | "reviewing"
  | "paid"
  | "rejected";

export interface MockTask {
  id: string;
  title: string;
  checklist: string[];
  bountyUsd: number;
  proofType: ProofType;
  /** Empty / omitted while listed on the market (no payee yet). */
  workerEns?: string;
  /** Assigned GitHub login after claim accept (or direct assign). */
  githubLogin?: string;
  status: TaskStatus;
  marketStatus?: MarketStatus;
  /** Up to 3 catalog tag ids (cybersecurity, software, …). */
  tags?: string[];
  repo?: string;
  issue?: string;
  createdAt: string;
  /** GitHub path only — where the worker agent is in connect→work→PR→proof→pay. */
  agentPhase?: AgentWorkPhase;
  /** Prefill when agent “opens” a PR (mock). */
  agentPrNumber?: number;
  agentMergeSha?: string;
  /** Listing organiser. Payouts spend only this organiser's deposits. */
  organiserEns?: string;
}

export type ClaimStatus = "pending" | "accepted" | "rejected";

export interface MockTaskClaim {
  id: string;
  taskId: string;
  workerGithubLogin: string;
  workerEns: string;
  skillsSnapshot?: string;
  status: ClaimStatus;
  createdAt: string;
}

export type NotificationKind =
  | "assignment"
  | "agent"
  | "proof"
  | "payout"
  | "github";

export interface MockNotification {
  id: string;
  at: string;
  kind: NotificationKind;
  title: string;
  body: string;
  taskId?: string;
  read: boolean;
}

export interface MockWorkerWallet {
  ens: string;
  address: string;
  balanceUsd: number;
  allowlisted: boolean;
  tokenLabel: string;
  recent: { label: string; amountUsd: number; at: string; taskId?: string }[];
}

/**
 * Structured GitHub security-PR proof receipt.
 * A URL alone is not proof — the worker signs this binding offline (mock EIP-712).
 */
export interface MockGithubProofReceipt {
  taskId: string;
  workerEns: string;
  repo: string;
  prNumber: number;
  mergeCommitSha: string;
  issue: string;
  signedAt: string;
  /** Mock EIP-712 signature hex; verified offline against fixture rules. */
  signature: string;
}

/**
 * Fixture row for a merged PR the mock GitHub API would return.
 * Live GitHub OAuth/API is out of MVP (SCOPE cut list #2).
 */
export interface MockGithubPrFixture {
  repo: string;
  prNumber: number;
  merged: boolean;
  mergeCommitSha: string;
  authorLogin: string;
  linkedIssues: string[];
}

export interface MockProof {
  taskId: string;
  submittedAt: string;
  /**
   * EIP-712 check-in payload string for `signed_check_in`.
   * Omitted when `receipt` is present (`github_security_pr`).
   */
  payload?: string;
  /** Structured signed receipt for `github_security_pr` (never a bare URL). */
  receipt?: MockGithubProofReceipt;
  hardFacts: { label: string; ok: boolean }[];
  aiVerdict: AiVerdict;
  aiReasons: string[];
}

/** Mock org GitHub connection shown on create-task / settings (no OAuth). */
export const MOCK_CONNECTED_GITHUB = {
  connected: true as const,
  org: "0xGp",
  repo: "0xGp/volpay",
  defaultBranch: "main",
  connectedAt: "2026-03-01T09:00:00Z",
};

/** Repos the organiser can mock-import before creating a task. */
export const MOCK_IMPORTABLE_REPOS = [
  { fullName: "0xGp/volpay", defaultBranch: "main" },
  { fullName: "0xGp/volpay-bounties", defaultBranch: "main" },
] as const;

/**
 * GitHub user row for create-task search → exclusive org ENSv2 map (Phase 02 UI).
 * `workerEns` is 1:1 with `login` in this fixture set.
 */
export interface MockGithubAssignableUser {
  login: string;
  displayName: string;
  avatar: string;
  /** Org ENSv2 payee — exclusive to this GitHub login in the mock. */
  workerEns: string;
  /** When true, assignment notification can fire immediately after save. */
  githubConnected: boolean;
}

/**
 * Searchable assignable workers (avatar + login → ENSv2).
 * Do not reuse workerEns across two logins — exclusive map.
 */
export const mockGithubAssignableUsers: MockGithubAssignableUser[] = [
  {
    login: "tunde-dev",
    displayName: "Tunde",
    avatar: "/avatars/tunde.svg",
    workerEns: "tunde-dev.volpay.eth",
    githubConnected: true,
  },
  {
    login: "amaka-vol",
    displayName: "Amaka",
    avatar: "/avatars/amaka.svg",
    workerEns: "amaka-vol.volpay.eth",
    githubConnected: false,
  },
];

/**
 * Filters mock GitHub users by login or display name (case-insensitive).
 * Inputs: query string. Output: matching assignable rows (empty query → all).
 */
export function searchMockGithubUsers(query: string): MockGithubAssignableUser[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...mockGithubAssignableUsers];
  return mockGithubAssignableUsers.filter(
    (u) =>
      u.login.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      u.workerEns.toLowerCase().includes(q),
  );
}

/**
 * Returns whether this GitHub login is already bound to a different ENS than proposed.
 * Inputs: login, ens. Output: conflict reason or null when free / matching.
 */
export function exclusiveGithubEnsConflict(
  login: string,
  workerEns: string,
): string | null {
  const byLogin = mockGithubAssignableUsers.find(
    (u) => u.login.toLowerCase() === login.trim().toLowerCase(),
  );
  const byEns = mockGithubAssignableUsers.find(
    (u) => u.workerEns.toLowerCase() === workerEns.trim().toLowerCase(),
  );
  if (byLogin && byLogin.workerEns.toLowerCase() !== workerEns.trim().toLowerCase()) {
    return `@${login} is already mapped to ${byLogin.workerEns}`;
  }
  if (byEns && byEns.login.toLowerCase() !== login.trim().toLowerCase()) {
    return `${workerEns} is already mapped to @${byEns.login}`;
  }
  return null;
}

/**
 * Deterministic mock signature for a GitHub proof receipt.
 * Demo-only; not a real cryptographic EIP-712 digest.
 */
export function mockGithubReceiptSignature(
  fields: Omit<MockGithubProofReceipt, "signature">,
): string {
  const body = [
    fields.taskId,
    fields.workerEns,
    fields.repo,
    String(fields.prNumber),
    fields.mergeCommitSha,
    fields.issue,
    fields.signedAt,
  ].join("|");
  // Stable hex-looking token from the binding (not a secret).
  let h = 0;
  for (let i = 0; i < body.length; i += 1) {
    h = (h * 31 + body.charCodeAt(i)) >>> 0;
  }
  const tail = fields.mergeCommitSha.slice(0, 8);
  return `0xmockgh${h.toString(16).padStart(8, "0")}${tail}`;
}

export interface MockPayout {
  id: string;
  taskId: string;
  workerEns: string;
  amountUsd: number;
  badge: PayoutBadge;
  txHash?: string;
  reason?: string;
  /** Merge commit the payout agent bound this request to, when the proof is a GitHub PR. */
  mergeCommitSha?: string;
  /** Listing organiser ENS — fund source; different organisers pay separately. */
  organiserEns?: string;
}

export interface MockAuditEntry {
  id: string;
  at: string;
  kind: string;
  detail: string;
  taskId?: string;
}

export interface MockEnsRecord {
  /** Central ENSv2 name under volpay.eth — payout identity. */
  name: string;
  address: string;
  /**
   * Optional personal / legacy ENS label (user-facing “ENSv1”).
   * Display only — never used as the Bloxchain payee.
   */
  personalEns?: string;
  /** GitHub login — profile name on boards. */
  githubLogin?: string;
  /** Profile avatar (GitHub / ENS avatar mock path). */
  avatar: string;
  /** Fallback label when GitHub login absent (e.g. payout agent). */
  displayName: string;
  agentContext?: string;
  agentEndpointWeb?: string;
}

export const MOCK_ORGANISER = {
  name: "0xGp",
  ens: "volpay.eth",
  role: "Owner",
  github: {
    connected: true as const,
    org: "0xGp",
    login: "0xGp",
    connectedAt: "2026-03-01T09:00:00Z",
  },
};

/**
 * Primary demo worker = GitHub security path (core narrative).
 * Profile = GitHub; payout = ENSv2 `tunde-dev.volpay.eth` (not personalEns).
 */
export const MOCK_WORKER = {
  name: "Tunde",
  /** Central ENSv2 payee under volpay.eth */
  ens: "tunde-dev.volpay.eth",
  /** Personal / legacy ENS — display only */
  personalEns: "tunde.eth",
  address: "0xTUND3000000000000000000000000000000E",
  github: {
    connected: true as const,
    login: "tunde-dev",
    connectedAt: "2026-03-01T08:00:00Z",
  },
};

/** Thin volunteer path identity (organiser demo only — not the worker desk). */
export const MOCK_VOLUNTEER = {
  name: "Amaka",
  ens: "amaka-vol.volpay.eth",
  personalEns: "amaka.eth",
  address: "0xA11CE0000000000000000000000000000000A11C",
  github: {
    connected: false as const,
    login: "amaka-vol",
  },
};

export const MOCK_WORKER_WALLET: MockWorkerWallet = {
  ens: "tunde-dev.volpay.eth",
  address: "0xTUND3000000000000000000000000000000E",
  balanceUsd: 90,
  allowlisted: true,
  tokenLabel: "MockUSDC",
  recent: [
    {
      label: "CORS harden payout",
      amountUsd: 90,
      at: "2026-03-01T17:10:00Z",
      taskId: "tsk_08",
    },
  ],
};

export const mockTasks: MockTask[] = [
  {
    id: "tsk_01",
    title: "Check-in desk — morning shift",
    checklist: [
      "Arrive 15 min early",
      "Verify badge QR",
      "Log guest count hourly",
    ],
    bountyUsd: 25,
    proofType: "signed_check_in",
    workerEns: "amaka-vol.volpay.eth",
    status: "submitted",
    createdAt: "2026-03-04T08:00:00Z",
  },
  {
    id: "tsk_02",
    title: "Security: fix auth bypass in /api/session",
    checklist: [
      "Reproduce issue",
      "Patch without breaking login",
      "Add regression test",
      "PR merged to main",
    ],
    bountyUsd: 150,
    proofType: "github_security_pr",
    workerEns: "tunde-dev.volpay.eth",
    status: "reviewing",
    repo: "0xGp/volpay",
    issue: "#12",
    createdAt: "2026-03-04T09:30:00Z",
    agentPhase: "proof_submitted",
    agentPrNumber: 42,
    agentMergeSha: "a1b2c3d4e5f6789012345678901234567890abcd",
  },
  {
    id: "tsk_03",
    title: "Help desk — afternoon float",
    checklist: ["Cover lounge", "Escalation notes", "Handoff to night lead"],
    bountyUsd: 20,
    proofType: "signed_check_in",
    workerEns: "amaka-vol.volpay.eth",
    status: "paid",
    createdAt: "2026-03-03T14:00:00Z",
  },
  {
    id: "tsk_04",
    title: "Security: dependency pin for xss vector",
    checklist: ["Confirm CVE", "Bump package", "Merged PR"],
    bountyUsd: 80,
    proofType: "github_security_pr",
    workerEns: "tunde-dev.volpay.eth",
    status: "blocked",
    repo: "0xGp/volpay",
    issue: "#18",
    createdAt: "2026-03-02T11:00:00Z",
    agentPhase: "proof_submitted",
    agentPrNumber: 28,
    agentMergeSha: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  },
  {
    id: "tsk_05",
    title: "Setup — registration table",
    checklist: ["Tables up by 07:30", "Signage placed", "Wifi sheet printed"],
    bountyUsd: 30,
    proofType: "signed_check_in",
    workerEns: "amaka-vol.volpay.eth",
    status: "open",
    createdAt: "2026-03-04T16:00:00Z",
  },
  {
    id: "tsk_06",
    title: "Security: rate-limit login brute force",
    checklist: ["Add rate limiter", "Cover tests", "Merged PR", "Sign proof receipt"],
    bountyUsd: 120,
    proofType: "github_security_pr",
    workerEns: "tunde-dev.volpay.eth",
    status: "open",
    repo: "0xGp/volpay",
    issue: "#21",
    createdAt: "2026-03-04T17:10:00Z",
    agentPhase: "awaiting_start",
    agentPrNumber: 55,
    agentMergeSha: "c0ffee00112233445566778899aabbccddeeff00",
  },
  {
    id: "tsk_07",
    title: "Volunteer runner — hall B",
    checklist: ["Guide speakers", "Keep aisles clear", "Radio check every 30m"],
    bountyUsd: 35,
    proofType: "signed_check_in",
    workerEns: "amaka-vol.volpay.eth",
    status: "reviewing",
    createdAt: "2026-03-04T11:20:00Z",
  },
  {
    id: "tsk_08",
    title: "Security: harden CORS on public API",
    checklist: ["Lock origins", "Add regression", "Merged PR"],
    bountyUsd: 90,
    proofType: "github_security_pr",
    workerEns: "tunde-dev.volpay.eth",
    status: "paid",
    repo: "0xGp/volpay",
    issue: "#9",
    createdAt: "2026-03-01T13:00:00Z",
    agentPhase: "paid",
    agentPrNumber: 31,
    agentMergeSha: "f00dcafe11112222333344445555666677778888",
  },
  {
    id: "tsk_09",
    title: "Security: sanitize SSRF in webhook proxy",
    checklist: ["Reproduce SSRF", "Block internal hosts", "Merged PR", "Sign receipt"],
    bountyUsd: 200,
    proofType: "github_security_pr",
    workerEns: "tunde-dev.volpay.eth",
    status: "open",
    repo: "0xGp/volpay",
    issue: "#27",
    createdAt: "2026-03-04T18:00:00Z",
    agentPhase: "awaiting_start",
    agentPrNumber: 61,
    agentMergeSha: "deadbeef00112233445566778899aabbccddeeff",
  },
];

/** In-app notifications for the signed-in worker (assignment → pay). */
export const mockNotifications: MockNotification[] = [
  {
    id: "ntf_1",
    at: "2026-03-04T18:01:00Z",
    kind: "assignment",
    title: "New bounty assigned",
    body: "SSRF webhook proxy · $200 · #27 — start your agent when ready.",
    taskId: "tsk_09",
    read: false,
  },
  {
    id: "ntf_2",
    at: "2026-03-04T17:12:00Z",
    kind: "assignment",
    title: "Assigned: rate-limit login",
    body: "Organiser assigned tunde-dev.volpay.eth · issue #21 · $120.",
    taskId: "tsk_06",
    read: false,
  },
  {
    id: "ntf_3",
    at: "2026-03-04T15:42:00Z",
    kind: "proof",
    title: "Proof in organiser review",
    body: "Auth bypass receipt submitted — AI unsure, waiting on review.",
    taskId: "tsk_02",
    read: true,
  },
  {
    id: "ntf_4",
    at: "2026-03-01T17:10:00Z",
    kind: "payout",
    title: "Paid $90 MockUSDC",
    body: "CORS PR settled to your allowlisted wallet.",
    taskId: "tsk_08",
    read: true,
  },
  {
    id: "ntf_5",
    at: "2026-03-01T08:00:00Z",
    kind: "github",
    title: "GitHub connected",
    body: "Linked @tunde-dev to tunde-dev.volpay.eth.",
    read: true,
  },
];

/** Fixture merged-PR rows used by mock hard-fact checks (no live GitHub). */
export const mockGithubPrFixtures: MockGithubPrFixture[] = [
  {
    repo: "0xGp/volpay",
    prNumber: 42,
    merged: true,
    mergeCommitSha: "a1b2c3d4e5f6789012345678901234567890abcd",
    authorLogin: "tunde-dev",
    linkedIssues: ["#12"],
  },
  {
    repo: "0xGp/volpay",
    prNumber: 31,
    merged: true,
    mergeCommitSha: "f00dcafe11112222333344445555666677778888",
    authorLogin: "tunde-dev",
    linkedIssues: ["#9"],
  },
  {
    repo: "0xGp/volpay",
    prNumber: 55,
    merged: true,
    mergeCommitSha: "c0ffee00112233445566778899aabbccddeeff00",
    authorLogin: "tunde-dev",
    linkedIssues: ["#21"],
  },
  {
    repo: "0xGp/volpay",
    prNumber: 61,
    merged: true,
    mergeCommitSha: "deadbeef00112233445566778899aabbccddeeff",
    authorLogin: "tunde-dev",
    linkedIssues: ["#27"],
  },
];

/** Optional ENS → GitHub login binding for mock author checks. */
export const mockEnsGithubLogins: Record<string, string> = {
  "tunde-dev.volpay.eth": "tunde-dev",
  "amaka-vol.volpay.eth": "amaka-vol",
};

const tsk02ReceiptFields = {
  taskId: "tsk_02",
  workerEns: "tunde-dev.volpay.eth",
  repo: "0xGp/volpay",
  prNumber: 42,
  mergeCommitSha: "a1b2c3d4e5f6789012345678901234567890abcd",
  issue: "#12",
  signedAt: "2026-03-04T15:40:00Z",
} as const;

const tsk08ReceiptFields = {
  taskId: "tsk_08",
  workerEns: "tunde-dev.volpay.eth",
  repo: "0xGp/volpay",
  prNumber: 31,
  mergeCommitSha: "f00dcafe11112222333344445555666677778888",
  issue: "#9",
  signedAt: "2026-03-01T16:40:00Z",
} as const;

export const mockProofs: Record<string, MockProof> = {
  tsk_01: {
    taskId: "tsk_01",
    submittedAt: "2026-03-04T12:10:00Z",
    payload: "eip712:checkin:desk-amaka-0912",
    hardFacts: [
      { label: "Signature valid (desk lead)", ok: true },
      { label: "Code not reused", ok: true },
      { label: "Task not paid before", ok: true },
    ],
    aiVerdict: "pass",
    aiReasons: [
      "Shift window matches checklist",
      "Guest count log present",
      "No anomalies in timing",
    ],
  },
  tsk_02: {
    taskId: "tsk_02",
    submittedAt: "2026-03-04T15:40:00Z",
    receipt: {
      ...tsk02ReceiptFields,
      signature: mockGithubReceiptSignature(tsk02ReceiptFields),
    },
    hardFacts: [
      { label: "Worker signature valid", ok: true },
      { label: "PR merged", ok: true },
      { label: "Repo matches task", ok: true },
      { label: "Issue binding matches", ok: true },
      { label: "Merge commit matches", ok: true },
      { label: "Worker ENS resolves", ok: true },
      { label: "Task not paid before", ok: true },
      { label: "PR author matches ENS GitHub", ok: true },
    ],
    aiVerdict: "unsure",
    aiReasons: [
      "Auth path covered",
      "Regression test present",
      "Unsure: edge case for expired sessions",
    ],
  },
  tsk_07: {
    taskId: "tsk_07",
    submittedAt: "2026-03-04T14:05:00Z",
    payload: "eip712:checkin:hallb-amaka-1405",
    hardFacts: [
      { label: "Signature valid (desk lead)", ok: true },
      { label: "Code not reused", ok: true },
      { label: "Task not paid before", ok: true },
    ],
    aiVerdict: "pass",
    aiReasons: [
      "Radio checks logged",
      "Shift window matches roster",
      "No duplicate check-in detected",
    ],
  },
  tsk_08: {
    taskId: "tsk_08",
    submittedAt: "2026-03-01T16:40:00Z",
    receipt: {
      ...tsk08ReceiptFields,
      signature: mockGithubReceiptSignature(tsk08ReceiptFields),
    },
    hardFacts: [
      { label: "Worker signature valid", ok: true },
      { label: "PR merged", ok: true },
      { label: "Repo matches task", ok: true },
      { label: "Issue binding matches", ok: true },
      { label: "Merge commit matches", ok: true },
      { label: "Worker ENS resolves", ok: true },
      { label: "Task not paid before", ok: true },
      { label: "PR author matches ENS GitHub", ok: true },
    ],
    aiVerdict: "pass",
    aiReasons: [
      "CORS origins locked to allowlist",
      "Regression test covers cross-origin POST",
      "No leftover wildcard Access-Control-Allow-Origin",
    ],
  },
};

export const mockPayouts: MockPayout[] = [
  {
    id: "pay_01",
    taskId: "tsk_03",
    workerEns: "amaka-vol.volpay.eth",
    amountUsd: 20,
    badge: "allowed",
    txHash: "0xabc123def4567890abc123def4567890abc123def4567890abc123def4567890",
  },
  {
    id: "pay_02",
    taskId: "tsk_04",
    workerEns: "0xBAD000000000000000000000000000000000BAD",
    amountUsd: 80,
    badge: "blocked",
    reason: "Payee not on allowlist",
  },
  {
    id: "pay_03",
    taskId: "tsk_02",
    workerEns: "tunde-dev.volpay.eth",
    amountUsd: 150,
    badge: "waiting",
    reason: "AI unsure — organiser review",
  },
  {
    id: "pay_04",
    taskId: "tsk_08",
    workerEns: "tunde-dev.volpay.eth",
    amountUsd: 90,
    badge: "allowed",
    txHash: "0xcorr591aa22bb33cc44dd55ee66ff77889900aa11bb22cc33dd44ee55ff66",
  },
  {
    id: "pay_05",
    taskId: "tsk_07",
    workerEns: "amaka-vol.volpay.eth",
    amountUsd: 35,
    badge: "waiting",
    reason: "Organiser final review",
  },
];

export const mockAudit: MockAuditEntry[] = [
  {
    id: "aud_1",
    at: "2026-03-04T15:42:00Z",
    kind: "ai_verdict",
    detail: "tsk_02 → unsure (session edge case)",
    taskId: "tsk_02",
  },
  {
    id: "aud_2",
    at: "2026-03-04T12:11:00Z",
    kind: "hard_facts",
    detail: "tsk_01 all facts passed",
    taskId: "tsk_01",
  },
  {
    id: "aud_3",
    at: "2026-03-03T18:02:00Z",
    kind: "payout",
    detail: "Allowed payout to amaka-vol.volpay.eth · $20",
    taskId: "tsk_03",
  },
  {
    id: "aud_4",
    at: "2026-03-02T16:20:00Z",
    kind: "payout",
    detail: "Blocked payout — unlisted address",
    taskId: "tsk_04",
  },
  {
    id: "aud_5",
    at: "2026-03-04T10:05:00Z",
    kind: "swap",
    detail: "Uniswap fund: 0.4 ETH → 820 MockUSDC into treasury",
  },
  {
    id: "aud_6",
    at: "2026-03-04T14:06:00Z",
    kind: "ai_verdict",
    detail: "tsk_07 → pass (hall B check-in)",
    taskId: "tsk_07",
  },
  {
    id: "aud_7",
    at: "2026-03-01T17:10:00Z",
    kind: "payout",
    detail: "Allowed payout to tunde-dev.volpay.eth · $90 (CORS PR)",
    taskId: "tsk_08",
  },
  {
    id: "aud_8",
    at: "2026-03-04T09:35:00Z",
    kind: "task_created",
    detail: "tsk_02 assigned to tunde-dev.volpay.eth (github_security_pr)",
    taskId: "tsk_02",
  },
];

export const mockEns: MockEnsRecord[] = [
  {
    name: "volpay.eth",
    address: "0xV0LPAY000000000000000000000000000000001",
    displayName: "Volpay",
    githubLogin: "0xGp",
    avatar: "/avatars/volpay.svg",
  },
  {
    name: "payout.volpay.eth",
    address: "0xPAY0UT00000000000000000000000000000002",
    displayName: "Payout agent",
    avatar: "/avatars/payout.svg",
    agentContext:
      "Volpay payout agent. Requests small listed-worker payouts after proof verification. Never Owner/Broadcaster/Recovery.",
    agentEndpointWeb: "https://volpay.example/agent",
  },
  {
    name: "amaka-vol.volpay.eth",
    address: "0xA11CE0000000000000000000000000000000A11C",
    displayName: "Amaka",
    personalEns: "amaka.eth",
    githubLogin: "amaka-vol",
    avatar: "/avatars/amaka.svg",
  },
  {
    name: "tunde-dev.volpay.eth",
    address: "0xTUND3000000000000000000000000000000E",
    displayName: "Tunde",
    personalEns: "tunde.eth",
    githubLogin: "tunde-dev",
    avatar: "/avatars/tunde.svg",
  },
];

/** Organiser inbox: proof submitted, validation, payout outcomes. */
export const mockOrganiserNotifications: MockNotification[] = [
  {
    id: "ontf_1",
    at: "2026-03-04T15:42:00Z",
    kind: "proof",
    title: "Proof needs review",
    body: "Auth bypass · AI unsure — debate hard facts vs checklist.",
    taskId: "tsk_02",
    read: false,
  },
  {
    id: "ontf_2",
    at: "2026-03-04T18:01:00Z",
    kind: "assignment",
    title: "Bounty posted",
    body: "SSRF webhook · assigned tunde-dev.volpay.eth · $200.",
    taskId: "tsk_09",
    read: false,
  },
  {
    id: "ontf_3",
    at: "2026-03-01T17:10:00Z",
    kind: "payout",
    title: "Allowed payout",
    body: "CORS PR · $90 → tunde-dev.volpay.eth (ENSv2).",
    taskId: "tsk_08",
    read: true,
  },
  {
    id: "ontf_4",
    at: "2026-03-02T16:20:00Z",
    kind: "payout",
    title: "Blocked payout",
    body: "XSS pin · unlisted address reverted on-chain.",
    taskId: "tsk_04",
    read: true,
  },
];

/**
 * Looks up a mock ENS profile (addr + avatar + GitHub + personal ENS).
 * @param ens - full ENSv2 name (case-insensitive)
 * @returns record or undefined when unknown
 */
export function getEnsProfile(ens?: string | null): MockEnsRecord | undefined {
  if (!ens?.trim()) return undefined;
  const key = ens.trim().toLowerCase();
  return mockEns.find((r) => r.name === key);
}

/**
 * Profile label for boards: GitHub login preferred, else displayName.
 * @param ens - assigned ENSv2 payee on the task (empty while listed)
 */
export function profileLabelForEns(ens?: string | null): string {
  if (!ens?.trim()) return "Open market";
  const p = getEnsProfile(ens);
  if (p?.githubLogin) return `@${p.githubLogin}`;
  return p?.displayName ?? ens.split(".")[0] ?? ens;
}

/**
 * Avatar path for an assigned ENSv2 worker.
 * @param ens - payout ENS
 */
export function profileAvatarForEns(ens: string): string | undefined {
  return getEnsProfile(ens)?.avatar;
}

/**
 * Resolves the ENSv2 payee for a task (assignment identity).
 * Personal / legacy ENS is never returned here.
 * @param task - assigned task
 */
export function payoutEnsForTask(task: MockTask): string {
  return task.workerEns ?? "";
}

export const mockLastSwap = {
  pair: "ETH → MockUSDC",
  amountIn: "0.40 ETH",
  amountOut: "820 MockUSDC",
  txHash: "0xswap91aa22bb33cc44dd55ee66ff77889900aa11bb22cc33dd44ee55ff667788",
  at: "2026-03-04T10:05:00Z",
  destination: "Bloxchain BasicAccount (treasury)",
};

/** Returns a mock task by id, or undefined. */
export function getTask(id: string): MockTask | undefined {
  return mockTasks.find((t) => t.id === id);
}

/** Returns mock tasks assigned to a worker ENS. */
export function getTasksForWorker(ens: string): MockTask[] {
  return mockTasks.filter((t) => t.workerEns === ens);
}

/**
 * Returns GitHub-security tasks for the worker desk (core narrative).
 * @param ens - worker ENS
 */
export function getGithubTasksForWorker(ens: string): MockTask[] {
  return getTasksForWorker(ens).filter((t) => t.proofType === "github_security_pr");
}

/**
 * Unread + recent notifications for the worker navbar.
 * @returns copy of mock notification list (newest first)
 */
export function getWorkerNotifications(): MockNotification[] {
  return [...mockNotifications].sort((a, b) => (a.at < b.at ? 1 : -1));
}

/**
 * Count of unread worker notifications.
 */
export function unreadNotificationCount(): number {
  return mockNotifications.filter((n) => !n.read).length;
}

/**
 * Organiser notifications (newest first).
 */
export function getOrganiserNotifications(): MockNotification[] {
  return [...mockOrganiserNotifications].sort((a, b) => (a.at < b.at ? 1 : -1));
}

/**
 * Unread organiser notification count.
 */
export function unreadOrganiserNotificationCount(): number {
  return mockOrganiserNotifications.filter((n) => !n.read).length;
}

/**
 * Payout rows for a worker’s ENSv2 payee (payments received table).
 * @param ens - central ENSv2 name
 */
export function getPayoutsForWorker(ens: string): MockPayout[] {
  const key = ens.trim().toLowerCase();
  return mockPayouts.filter((p) => p.workerEns.toLowerCase() === key);
}

/**
 * Finds a mock merged-PR fixture by repo + PR number.
 * @param repo - owner/name
 * @param prNumber - pull request number
 * @returns fixture or undefined
 */
export function findGithubPrFixture(
  repo: string,
  prNumber: number,
): MockGithubPrFixture | undefined {
  return mockGithubPrFixtures.find(
    (f) => f.repo === repo && f.prNumber === prNumber,
  );
}

/**
 * Suggests a fixture PR for a task when issue binding matches (demo prefill).
 * @param task - github_security_pr task with repo/issue
 * @returns matching fixture or undefined
 */
export function suggestGithubFixtureForTask(
  task: MockTask,
): MockGithubPrFixture | undefined {
  if (!task.repo || !task.issue) return undefined;
  return mockGithubPrFixtures.find(
    (f) => f.repo === task.repo && f.linkedIssues.includes(task.issue!),
  );
}
