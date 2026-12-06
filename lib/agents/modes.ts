/**
 * Payout agent + Particle Guard mode flags.
 * Settings / CLI / proof submit persist to Postgres; env seeds when the row is missing.
 */
import { eq } from "drizzle-orm";
import { agentModes, type AgentModesRow } from "@/db/schema";
import { db, isDatabaseConfigured } from "@/lib/db";

export const AGENT_MODES_ROW_ID = "default";

export type AgentModesState = {
  payoutAgentOn: boolean;
  particleGuardOn: boolean;
  relayReady: boolean;
  updatedAt: string | null;
};

/**
 * True when relay + account + RPC look configured (no secret values logged).
 */
export function isRelaySubmitReady(): boolean {
  return Boolean(
    process.env.BLOXCHAIN_ACCOUNT_ADDRESS?.trim() &&
      process.env.BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY?.trim() &&
      process.env.SEPOLIA_RPC_URL?.trim(),
  );
}

/**
 * True when an env mode string is explicitly on.
 */
export function isEnvModeOn(raw: string | undefined): boolean {
  return (raw ?? "").trim().toLowerCase() === "on";
}

/**
 * Env seed used only when the DB row does not exist yet.
 */
export function envModeDefaults(): {
  payoutAgentOn: boolean;
  particleGuardOn: boolean;
} {
  return {
    payoutAgentOn: isEnvModeOn(process.env.PAYOUT_AGENT_MODE),
    particleGuardOn: isEnvModeOn(process.env.PARTICLE_GUARD_MODE),
  };
}

/**
 * Maps a DB row into the API/UI shape.
 */
function rowToState(row: AgentModesRow): AgentModesState {
  return {
    payoutAgentOn: row.payoutAgentOn,
    particleGuardOn: row.particleGuardOn,
    relayReady: isRelaySubmitReady(),
    updatedAt: row.updatedAt?.toISOString() ?? null,
  };
}

/**
 * Loads agent modes, seeding from env when the singleton row is missing.
 */
export async function getAgentModes(): Promise<AgentModesState> {
  if (!isDatabaseConfigured()) {
    const seed = envModeDefaults();
    return {
      ...seed,
      relayReady: isRelaySubmitReady(),
      updatedAt: null,
    };
  }

  const [existing] = await db
    .select()
    .from(agentModes)
    .where(eq(agentModes.id, AGENT_MODES_ROW_ID))
    .limit(1);

  if (existing) return rowToState(existing);

  const seed = envModeDefaults();
  const [inserted] = await db
    .insert(agentModes)
    .values({
      id: AGENT_MODES_ROW_ID,
      payoutAgentOn: seed.payoutAgentOn,
      particleGuardOn: seed.particleGuardOn,
      updatedAt: new Date(),
    })
    .onConflictDoNothing()
    .returning();

  if (inserted) return rowToState(inserted);

  const [again] = await db
    .select()
    .from(agentModes)
    .where(eq(agentModes.id, AGENT_MODES_ROW_ID))
    .limit(1);
  if (again) return rowToState(again);

  return {
    ...seed,
    relayReady: isRelaySubmitReady(),
    updatedAt: null,
  };
}

/**
 * Updates one or both toggles on the singleton row.
 */
export async function setAgentModes(input: {
  payoutAgentOn?: boolean;
  particleGuardOn?: boolean;
}): Promise<AgentModesState> {
  const current = await getAgentModes();
  const next = {
    payoutAgentOn:
      typeof input.payoutAgentOn === "boolean"
        ? input.payoutAgentOn
        : current.payoutAgentOn,
    particleGuardOn:
      typeof input.particleGuardOn === "boolean"
        ? input.particleGuardOn
        : current.particleGuardOn,
  };

  if (!isDatabaseConfigured()) {
    return {
      ...next,
      relayReady: isRelaySubmitReady(),
      updatedAt: new Date().toISOString(),
    };
  }

  const [row] = await db
    .insert(agentModes)
    .values({
      id: AGENT_MODES_ROW_ID,
      payoutAgentOn: next.payoutAgentOn,
      particleGuardOn: next.particleGuardOn,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: agentModes.id,
      set: {
        payoutAgentOn: next.payoutAgentOn,
        particleGuardOn: next.particleGuardOn,
        updatedAt: new Date(),
      },
    })
    .returning();

  return row
    ? rowToState(row)
    : {
        ...next,
        relayReady: isRelaySubmitReady(),
        updatedAt: new Date().toISOString(),
      };
}

/**
 * True when Settings toggles allow a live Sepolia submit and relay keys are set.
 * Inputs: none. Output: boolean. Errors: none (DB miss → false for submit).
 */
export async function isLivePayoutSubmitEnabled(): Promise<boolean> {
  if (!isRelaySubmitReady()) return false;
  try {
    const modes = await getAgentModes();
    return modes.payoutAgentOn && modes.particleGuardOn;
  } catch {
    return false;
  }
}
