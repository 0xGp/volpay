/**
 * Live worker identity: exclusive GitHub ↔ org ENSv2 map in Postgres.
 */
import { eq } from "drizzle-orm";
import { workers, type WorkerRow } from "@/db/schema";
import { db } from "@/lib/db";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";

export interface UpsertWorkerInput {
  githubLogin: string;
  ensName?: string;
  displayName?: string;
  avatarUrl?: string;
  markConnected?: boolean;
}

/**
 * Upserts a worker by GitHub login (exclusive ENS auto from login + org parent).
 * Inputs: GitHub profile fields. Outputs: worker row. Errors: throws on DB failure.
 */
export async function upsertWorkerIdentity(
  input: UpsertWorkerInput,
): Promise<WorkerRow> {
  const login = input.githubLogin.trim().replace(/^@/, "");
  if (!login) throw new Error("githubLogin is required");
  const ensName = (input.ensName?.trim() || payeeEnsFromGithubLogin(login)).toLowerCase();
  const now = new Date();
  const existing = await getWorkerByGithubLogin(login);

  if (existing) {
    const [row] = await db
      .update(workers)
      .set({
        ensName,
        displayName: input.displayName ?? existing.displayName,
        avatarUrl: input.avatarUrl ?? existing.avatarUrl,
        githubConnectedAt: input.markConnected
          ? now
          : existing.githubConnectedAt,
        updatedAt: now,
      })
      .where(eq(workers.id, existing.id))
      .returning();
    if (!row) throw new Error("Failed to update worker");
    return row;
  }

  const [row] = await db
    .insert(workers)
    .values({
      id: `wkr_${login.toLowerCase()}`,
      ensName,
      githubLogin: login,
      displayName: input.displayName ?? login,
      avatarUrl: input.avatarUrl ?? null,
      githubConnectedAt: input.markConnected ? now : null,
      allowlisted: false,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  if (!row) throw new Error("Failed to insert worker");
  return row;
}

/**
 * Marks a worker GitHub-connected after OAuth (creates row if needed).
 */
export async function markWorkerGithubConnected(profile: {
  login: string;
  displayName?: string;
  avatarUrl?: string;
}): Promise<WorkerRow> {
  return upsertWorkerIdentity({
    githubLogin: profile.login,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    markConnected: true,
  });
}

/**
 * Looks up a worker by GitHub login (case-insensitive via lower stored login).
 */
export async function getWorkerByGithubLogin(
  login: string,
): Promise<WorkerRow | null> {
  const key = login.trim().replace(/^@/, "");
  const [row] = await db
    .select()
    .from(workers)
    .where(eq(workers.githubLogin, key))
    .limit(1);
  return row ?? null;
}

/**
 * Looks up a worker by ENSv2 payee name.
 */
export async function getWorkerByEns(ensName: string): Promise<WorkerRow | null> {
  const [row] = await db
    .select()
    .from(workers)
    .where(eq(workers.ensName, ensName.trim().toLowerCase()))
    .limit(1);
  return row ?? null;
}

/**
 * Finds worker by ENS or GitHub login.
 */
export async function findWorker(opts: {
  ens?: string;
  githubLogin?: string;
}): Promise<WorkerRow | null> {
  if (opts.githubLogin) {
    const byLogin = await getWorkerByGithubLogin(opts.githubLogin);
    if (byLogin) return byLogin;
  }
  if (opts.ens) {
    return getWorkerByEns(opts.ens);
  }
  return null;
}

/**
 * Whether this GitHub login is already bound to a different ENS.
 */
export async function liveExclusiveGithubEnsConflict(
  login: string,
  workerEns: string,
): Promise<string | null> {
  const byLogin = await getWorkerByGithubLogin(login);
  const byEns = await getWorkerByEns(workerEns);
  if (byLogin && byLogin.ensName.toLowerCase() !== workerEns.trim().toLowerCase()) {
    return `@${login} is already mapped to ${byLogin.ensName}`;
  }
  if (
    byEns &&
    byEns.githubLogin.toLowerCase() !== login.trim().replace(/^@/, "").toLowerCase()
  ) {
    return `${workerEns} is already mapped to @${byEns.githubLogin}`;
  }
  return null;
}

/**
 * Lists workers (for debug / board enrichment).
 */
export async function listWorkers(): Promise<WorkerRow[]> {
  return db.select().from(workers);
}
