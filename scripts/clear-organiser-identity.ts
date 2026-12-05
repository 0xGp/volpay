/**
 * Clears organiser identity rows so Connect can re-link wallet ENS → GitHub.
 * Run: npx --yes tsx scripts/clear-organiser-identity.ts [githubLogin…]
 * With no args, clears rows whose ens_name is the org parent or not a worker subname pattern.
 */
import { config } from "dotenv";
config({ path: ".env" });

import { inArray } from "drizzle-orm";
import { workers } from "@/db/schema";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import { getOrgEnsParent } from "@/lib/github/org-ens";

/**
 * Deletes identity rows for the given GitHub logins, or known organiser-style names.
 * Inputs: optional login list from argv. Output: deleted count to stdout. Errors: exit 1.
 */
async function main(): Promise<void> {
  if (!isDatabaseConfigured()) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }
  const logins = process.argv.slice(2).map((s) => s.trim().replace(/^@/, "")).filter(Boolean);
  const db = getDb();
  const parent = getOrgEnsParent().toLowerCase();

  if (logins.length > 0) {
    const deleted = await db
      .delete(workers)
      .where(inArray(workers.githubLogin, logins))
      .returning({ login: workers.githubLogin, ens: workers.ensName });
    console.log(`Cleared ${deleted.length} identity row(s) by login:`);
    for (const row of deleted) {
      console.log(`  @${row.login} · ${row.ens}`);
    }
    return;
  }

  const all = await db.select().from(workers);
  const targets = all.filter((row) => {
    const ens = row.ensName.toLowerCase();
    // Organiser often uses parent ENS (volpay.eth) or a non-{login}.parent worker payee.
    if (ens === parent) return true;
    if (!ens.endsWith(`.${parent}`)) return true;
    return false;
  });

  if (targets.length === 0) {
    console.log("No organiser-style identity rows to clear.");
    console.log(`Tip: pass a login — npx --yes tsx scripts/clear-organiser-identity.ts <githubLogin>`);
    return;
  }

  const ids = targets.map((t) => t.id);
  const deleted = await db
    .delete(workers)
    .where(inArray(workers.id, ids))
    .returning({ login: workers.githubLogin, ens: workers.ensName });
  console.log(`Cleared ${deleted.length} organiser-style identity row(s):`);
  for (const row of deleted) {
    console.log(`  @${row.login} · ${row.ens}`);
  }
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
