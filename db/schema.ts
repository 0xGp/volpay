/**
 * Drizzle schema for live Volpay tasks, workers, proofs, market claims (hackathon MVP).
 */
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Worker identity: exclusive GitHub login ↔ org ENSv2 payee + agent profile. */
export const workers = pgTable(
  "workers",
  {
    id: text("id").primaryKey(),
    ensName: text("ens_name").notNull(),
    githubLogin: text("github_login").notNull(),
    displayName: text("display_name"),
    avatarUrl: text("avatar_url"),
    githubConnectedAt: timestamp("github_connected_at", { withTimezone: true }),
    payoutAddress: text("payout_address"),
    allowlisted: boolean("allowlisted").notNull().default(false),
    /** Agent skills free text (legacy / notes). */
    skills: text("skills"),
    /** Rules-based skill tags (max 3 catalog ids) for market match. */
    skillTags: jsonb("skill_tags").$type<string[]>().notNull().default([]),
    /** Portfolio or profile URL shown on claims. */
    portfolioUrl: text("portfolio_url"),
    /** Short agent description for organiser vet. */
    agentDescription: text("agent_description"),
    /** When true, the dev agent may Take over matching GitHub issues. */
    agentOn: boolean("agent_on").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("workers_ens_name_uidx").on(t.ensName),
    uniqueIndex("workers_github_login_uidx").on(t.githubLogin),
  ],
);

/**
 * Market / bounty task. Listed tasks have null workerEns until assign.
 * marketStatus: listed | claimed | assigned | in_progress | reviewing | paid | rejected
 */
export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  checklist: jsonb("checklist").$type<string[]>().notNull().default([]),
  bountyUsd: integer("bounty_usd").notNull(),
  proofType: text("proof_type").notNull(),
  /** Null while listed on the market; set on assign. */
  workerEns: text("worker_ens"),
  githubLogin: text("github_login"),
  repo: text("repo"),
  issue: text("issue"),
  /** Market skill tags (max 3 catalog ids) for rules-based match. */
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  status: text("status").notNull().default("open"),
  /** Market lifecycle: listed → claimed → assigned → … */
  marketStatus: text("market_status").notNull().default("listed"),
  agentPhase: text("agent_phase"),
  /** Merged PR number the worker recorded for live proof. */
  agentPrNumber: integer("agent_pr_number"),
  /** 40-char merge commit SHA recorded for live proof. */
  agentMergeSha: text("agent_merge_sha"),
    /** Listing organiser. Payouts may spend only this organiser's deposits. */
    organiserEns: text("organiser_ens"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Worker interest claims on a listed market task.
 * Organiser accepts one → assign sets task.workerEns.
 */
export const taskClaims = pgTable(
  "task_claims",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    workerGithubLogin: text("worker_github_login").notNull(),
    workerEns: text("worker_ens").notNull(),
    skillsSnapshot: text("skills_snapshot"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("task_claims_task_login_uidx").on(t.taskId, t.workerGithubLogin),
  ],
);

/** Submitted proof (one active receipt per task for MVP). */
export const proofs = pgTable(
  "proofs",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    proofType: text("proof_type").notNull(),
    receipt: jsonb("receipt").$type<Record<string, unknown>>(),
    payload: text("payload"),
    hardFacts: jsonb("hard_facts")
      .$type<{ label: string; ok: boolean }[]>()
      .notNull()
      .default([]),
    aiVerdict: text("ai_verdict").notNull().default("unsure"),
    aiReasons: jsonb("ai_reasons").$type<string[]>().notNull().default([]),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("proofs_task_id_uidx").on(t.taskId)],
);

/**
 * One payout request per task. Paid only after a confirmed chain tx.
 * The agent records the request; it does not mark paid without tx_hash.
 */
export const payouts = pgTable(
  "payouts",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    workerEns: text("worker_ens").notNull(),
    amountUsd: integer("amount_usd").notNull(),
    mergeCommitSha: text("merge_commit_sha"),
    badge: text("badge").notNull(),
    reason: text("reason"),
    txHash: text("tx_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payouts_task_id_uidx").on(t.taskId)],
);

/**
 * A verified token transfer from one organiser's linked wallet into the shared Particle account.
 * The credit belongs to that organiser only. The same transaction cannot be credited twice.
 */
export const organiserDeposits = pgTable("organiser_deposits", {
  txHash: text("tx_hash").primaryKey(),
  organiserEns: text("organiser_ens").notNull(),
  fromAddress: text("from_address").notNull(),
  amountUsd: integer("amount_usd").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Global toggles for live payout request + ParticleCS Guard submit.
 * Singleton row id = "default". CLI / Settings / proof submit write these.
 */
export const agentModes = pgTable("agent_modes", {
  id: text("id").primaryKey(),
  payoutAgentOn: boolean("payout_agent_on").notNull().default(false),
  particleGuardOn: boolean("particle_guard_on").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Live desk inbox (organiser / worker). */
export const deskNotifications = pgTable("desk_notifications", {
  id: text("id").primaryKey(),
  audience: text("audience").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  taskId: text("task_id"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WorkerRow = typeof workers.$inferSelect;
export type TaskRow = typeof tasks.$inferSelect;
export type TaskClaimRow = typeof taskClaims.$inferSelect;
export type ProofRow = typeof proofs.$inferSelect;
export type PayoutRow = typeof payouts.$inferSelect;
export type DeskNotificationRow = typeof deskNotifications.$inferSelect;
export type AgentModesRow = typeof agentModes.$inferSelect;
