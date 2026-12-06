/**
 * Live worker identity: exclusive GitHub ↔ org ENSv2 map in Postgres.
 */
import { eq } from "drizzle-orm";
import { workers, type WorkerRow } from "@/db/schema";
import { db } from "@/lib/db";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import { normalizeMarketTags } from "@/lib/market/tags";

export interface UpsertWorkerInput {
  githubLogin: string;
  ensName?: string;
  displayName?: string;
  avatarUrl?: string;
  markConnected?: boolean;
  payoutAddress?: string | null;
  skills?: string | null;
  skillTags?: string[] | null;
  portfolioUrl?: string | null;
  agentDescription?: string | null;
  /** When set, turns the dev agent on or off. Omitted leaves the stored value. */
  agentOn?: boolean;
}

export interface LinkedIdentity {
  githubLogin: string;
  ensName: string;
  displayName: string | null;
  avatarUrl: string | null;
  payoutAddress: string | null;
  githubConnectedAt: string | null;
  onChainAddress: string | null;
  exclusive: true;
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
        ...(input.payoutAddress !== undefined
          ? { payoutAddress: input.payoutAddress }
          : {}),
        ...(input.skills !== undefined ? { skills: input.skills } : {}),
        ...(input.skillTags !== undefined
          ? { skillTags: normalizeMarketTags(input.skillTags ?? []) }
          : {}),
        ...(input.portfolioUrl !== undefined
          ? { portfolioUrl: input.portfolioUrl }
          : {}),
        ...(input.agentDescription !== undefined
          ? { agentDescription: input.agentDescription }
          : {}),
        ...(input.agentOn !== undefined ? { agentOn: input.agentOn } : {}),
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
      payoutAddress: input.payoutAddress ?? null,
      allowlisted: false,
      skills: input.skills ?? null,
      skillTags: normalizeMarketTags(input.skillTags ?? []),
      portfolioUrl: input.portfolioUrl ?? null,
      agentDescription: input.agentDescription ?? null,
      agentOn: input.agentOn ?? false,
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

/** Shown when Take over runs while the profile toggle is off. */
export const AGENT_OFF_ERROR = "Turn the dev agent on from Profile";

/**
 * Blocks Take over while the profile toggle is off.
 * Inputs: stored agentOn flag. Output: error string, or null when the agent may claim.
 */
export function workerAgentOffReason(
  agentOn: boolean | null | undefined,
): string | null {
  return agentOn === true ? null : AGENT_OFF_ERROR;
}

/**
 * Updates agent profile fields for market claims (tags / portfolio / description / on-off).
 * Inputs: GitHub login + profile fields. Outputs: worker row.
 * Errors: throws if worker missing or DB failure.
 */
export async function updateWorkerAgentProfile(
  githubLogin: string,
  patch: {
    skills?: string | null;
    skillTags?: string[] | null;
    portfolioUrl?: string | null;
    agentDescription?: string | null;
    agentOn?: boolean;
  },
): Promise<WorkerRow> {
  const login = githubLogin.trim().replace(/^@/, "");
  const existing = await getWorkerByGithubLogin(login);
  if (!existing) {
    return upsertWorkerIdentity({
      githubLogin: login,
      skills: patch.skills,
      skillTags: patch.skillTags,
      portfolioUrl: patch.portfolioUrl,
      agentDescription: patch.agentDescription,
      agentOn: patch.agentOn,
      markConnected: true,
    });
  }
  return upsertWorkerIdentity({
    githubLogin: login,
    ensName: existing.ensName,
    displayName: existing.displayName ?? login,
    avatarUrl: existing.avatarUrl ?? undefined,
    skills: patch.skills !== undefined ? patch.skills : existing.skills,
    skillTags:
      patch.skillTags !== undefined
        ? patch.skillTags
        : existing.skillTags,
    portfolioUrl:
      patch.portfolioUrl !== undefined
        ? patch.portfolioUrl
        : existing.portfolioUrl,
    agentDescription:
      patch.agentDescription !== undefined
        ? patch.agentDescription
        : existing.agentDescription,
    agentOn:
      patch.agentOn !== undefined ? patch.agentOn : existing.agentOn,
  });
}

/**
 * Builds the public linked-identity shape for UI.
 * Inputs: worker row + optional on-chain address. Output: LinkedIdentity. Errors: none.
 */
export function workerToLinkedIdentity(
  row: WorkerRow,
  onChainAddress: string | null = null,
): LinkedIdentity {
  return {
    githubLogin: row.githubLogin,
    ensName: row.ensName,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    payoutAddress: row.payoutAddress,
    githubConnectedAt: row.githubConnectedAt?.toISOString() ?? null,
    onChainAddress,
    exclusive: true,
  };
}

/**
 * Removes the exclusive GitHub ↔ ENS ↔ wallet row for a login (organiser reset).
 * Inputs: GitHub login. Output: true when a row was deleted. Errors: DB throws.
 */
export async function clearIdentityForGithubLogin(
  githubLogin: string,
): Promise<boolean> {
  const login = githubLogin.trim().replace(/^@/, "");
  if (!login) return false;
  const existing = await getWorkerByGithubLogin(login);
  if (!existing) return false;
  await db.delete(workers).where(eq(workers.id, existing.id));
  return true;
}

/**
 * Links a GitHub login to an ENS name and wallet address.
 * Exclusive 1:1 — nobody else can claim that ENS or that GitHub login.
 * When `replaceExisting` is true, clears a prior map for this login first (organiser re-link).
 * Inputs: GitHub profile + wallet + optional ens. Output: linked identity.
 * Errors: throws on conflict or invalid address.
 */
export async function linkGithubWalletEns(input: {
  githubLogin: string;
  displayName?: string;
  avatarUrl?: string;
  walletAddress: string;
  ensName?: string;
  replaceExisting?: boolean;
}): Promise<LinkedIdentity> {
  const login = input.githubLogin.trim().replace(/^@/, "");
  if (!login) throw new Error("Connect GitHub first");
  const address = input.walletAddress.trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(address)) {
    throw new Error("Connect a wallet with a valid address");
  }
  const ensName = (
    input.ensName?.trim() || payeeEnsFromGithubLogin(login)
  ).toLowerCase();

  if (input.replaceExisting) {
    await clearIdentityForGithubLogin(login);
  }

  const conflict = await liveExclusiveGithubEnsConflict(login, ensName);
  if (conflict) throw new Error(conflict);

  const byEns = await getWorkerByEns(ensName);
  if (
    byEns &&
    byEns.payoutAddress &&
    byEns.payoutAddress.toLowerCase() !== address &&
    byEns.githubLogin.toLowerCase() !== login.toLowerCase()
  ) {
    throw new Error(`${ensName} is already linked to another wallet`);
  }

  const row = await upsertWorkerIdentity({
    githubLogin: login,
    ensName,
    displayName: input.displayName,
    avatarUrl: input.avatarUrl,
    markConnected: true,
    payoutAddress: address,
  });

  return workerToLinkedIdentity(row);
}
