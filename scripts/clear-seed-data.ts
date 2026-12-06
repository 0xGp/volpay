/**
 * Removes demo / selftest rows from Postgres. Keeps real Connect identities
 * (not market-selftest / tunde-dev fixtures).
 * Run: npx --yes tsx scripts/clear-seed-data.ts
 */
import "dotenv/config";
import { inArray, or, like, eq } from "drizzle-orm";
import {
  deskNotifications,
  organiserDeposits,
  payouts,
  proofs,
  taskClaims,
  tasks,
  workers,
} from "@/db/schema";
import { db } from "@/lib/db";

/** Fixture GitHub logins that must not stay in live DB. */
const SEED_GITHUB = ["market-selftest-worker", "tunde-dev"] as const;

async function main() {
  const claimDel = await db.delete(taskClaims).returning({ id: taskClaims.id });
  const proofDel = await db.delete(proofs).returning({ id: proofs.id });
  const payDel = await db.delete(payouts).returning({ id: payouts.id });
  const noteDel = await db
    .delete(deskNotifications)
    .returning({ id: deskNotifications.id });
  const depDel = await db
    .delete(organiserDeposits)
    .returning({ txHash: organiserDeposits.txHash });
  const taskDel = await db.delete(tasks).returning({ id: tasks.id });

  const seedWorkers = await db
    .delete(workers)
    .where(
      or(
        inArray(
          workers.githubLogin,
          SEED_GITHUB.map((g) => g),
        ),
        like(workers.ensName, "%selftest%"),
        eq(workers.ensName, "tunde-dev.volpay.eth"),
      ),
    )
    .returning({ ens: workers.ensName, gh: workers.githubLogin });

  const remaining = await db
    .select({
      ens: workers.ensName,
      gh: workers.githubLogin,
    })
    .from(workers);

  console.log(
    JSON.stringify(
      {
        deleted: {
          claims: claimDel.length,
          proofs: proofDel.length,
          payouts: payDel.length,
          notifications: noteDel.length,
          deposits: depDel.length,
          tasks: taskDel.length,
          seedWorkers,
        },
        keptWorkers: remaining,
      },
      null,
      2,
    ),
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
