/**
 * Per-organiser fund ledger.
 * Deposits and payouts are counted only for the organiser who listed the bounty.
 */
import { eq } from "drizzle-orm";
import { organiserDeposits, payouts, tasks } from "@/db/schema";
import { db } from "@/lib/db";

export interface OrganiserFund {
  organiserEns: string;
  depositedUsd: number;
  reservedUsd: number;
  availableUsd: number;
}

/**
 * Deposited, reserved, and available dollars for one organiser.
 * Inputs: ENS name. Output: fund totals. Errors: throws on database failure.
 */
export async function readOrganiserFund(organiserEns: string): Promise<OrganiserFund> {
  const key = organiserEns.trim().toLowerCase();
  const deposits = await db
    .select()
    .from(organiserDeposits)
    .where(eq(organiserDeposits.organiserEns, key));
  const depositedUsd = deposits.reduce((sum, row) => sum + row.amountUsd, 0);

  const reservedRows = await db
    .select({ amountUsd: payouts.amountUsd, badge: payouts.badge })
    .from(payouts)
    .innerJoin(tasks, eq(payouts.taskId, tasks.id))
    .where(eq(tasks.organiserEns, key));
  const reservedUsd = reservedRows.reduce((sum, row) => {
    if (row.badge === "waiting" || row.badge === "allowed") return sum + row.amountUsd;
    return sum;
  }, 0);

  return {
    organiserEns: key,
    depositedUsd,
    reservedUsd,
    availableUsd: Math.max(0, depositedUsd - reservedUsd),
  };
}

/**
 * Credits a verified deposit to one organiser.
 * Inputs: ENS, sender, tx hash, dollars. Output: updated fund.
 * Errors: throws when the hash is already credited to someone else, or the database fails.
 */
export async function creditOrganiserDeposit(input: {
  organiserEns: string;
  fromAddress: string;
  txHash: string;
  amountUsd: number;
}): Promise<OrganiserFund> {
  const key = input.organiserEns.trim().toLowerCase();
  const txHash = input.txHash.trim().toLowerCase();
  const [existing] = await db
    .select()
    .from(organiserDeposits)
    .where(eq(organiserDeposits.txHash, txHash))
    .limit(1);
  if (existing) {
    if (existing.organiserEns !== key) {
      throw new Error("This deposit is already credited to another organiser.");
    }
    return readOrganiserFund(key);
  }
  await db.insert(organiserDeposits).values({
    txHash,
    organiserEns: key,
    fromAddress: input.fromAddress.toLowerCase(),
    amountUsd: input.amountUsd,
    createdAt: new Date(),
  });
  return readOrganiserFund(key);
}
