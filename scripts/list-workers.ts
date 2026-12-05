/**
 * Lists worker identity rows (no secrets).
 * Run: npx --yes tsx scripts/list-workers.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { workers } from "@/db/schema";
import { getDb, isDatabaseConfigured } from "@/lib/db";

void (async () => {
  if (!isDatabaseConfigured()) {
    console.error("DATABASE_URL not set");
    process.exit(1);
  }
  const rows = await getDb().select().from(workers);
  console.log(`${rows.length} worker row(s)`);
  for (const r of rows) {
    console.log(
      `@${r.githubLogin} · ${r.ensName} · ${r.payoutAddress ?? "no wallet"}`,
    );
  }
  setTimeout(() => process.exit(0), 50);
})();
