/**
 * Drizzle schema for live Volpay tasks, workers, proofs (hackathon MVP).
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

/** Worker identity: exclusive GitHub login ↔ org ENSv2 payee. */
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
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("workers_ens_name_uidx").on(t.ensName),
    uniqueIndex("workers_github_login_uidx").on(t.githubLogin),
  ],
);

/** Assigned bounty / check-in task (shared by organiser, worker, public board). */
export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  checklist: jsonb("checklist").$type<string[]>().notNull().default([]),
  bountyUsd: integer("bounty_usd").notNull(),
  proofType: text("proof_type").notNull(),
  workerEns: text("worker_ens").notNull(),
  githubLogin: text("github_login"),
  repo: text("repo"),
  issue: text("issue"),
  status: text("status").notNull().default("open"),
  agentPhase: text("agent_phase"),
  /** Merged PR number the worker recorded for live proof. */
  agentPrNumber: integer("agent_pr_number"),
  /** 40-char merge commit SHA recorded for live proof. */
  agentMergeSha: text("agent_merge_sha"),
  organiserEns: text("organiser_ens"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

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
export type ProofRow = typeof proofs.$inferSelect;
export type PayoutRow = typeof payouts.$inferSelect;
export type DeskNotificationRow = typeof deskNotifications.$inferSelect;
