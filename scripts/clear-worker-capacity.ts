/**
 * Clears open capacity for a worker so Take over can run again.
 * Open assigned/in_progress/reviewing tasks → blocked; pending claims → rejected;
 * today's pickup claims are backdated so the daily counter resets to 0.
 * Does not invent payouts or touch paid rows.
 *
 * Usage: npx --yes tsx scripts/clear-worker-capacity.ts [githubLogin...]
 */
import { config } from "dotenv";
config({ path: ".env" });

import { and, eq, gte, ne, or } from "drizzle-orm";
import { taskClaims, tasks } from "@/db/schema";
import { getAgentCapacity, utcDayStart } from "@/lib/claims/capacity";
import { getDb, isDatabaseConfigured } from "@/lib/db";

/**
 * Clears unresolved + daily pickup capacity for one GitHub login.
 * Inputs: github login. Output: before/after capacity logs. Errors: DB throws.
 */
async function clearLogin(loginRaw: string): Promise<void> {
  const login = loginRaw.trim().replace(/^@/, "");
  if (!login) return;
  const db = getDb();

  const before = await getAgentCapacity(login);
  console.log(`before @${login}`, JSON.stringify(before));

  const open = await db
    .update(tasks)
    .set({
      status: "blocked",
      marketStatus: "open",
    })
    .where(
      and(
        eq(tasks.githubLogin, login),
        or(
          eq(tasks.marketStatus, "assigned"),
          eq(tasks.marketStatus, "in_progress"),
          eq(tasks.marketStatus, "reviewing"),
        ),
        ne(tasks.status, "paid"),
        ne(tasks.status, "rejected"),
      ),
    )
    .returning({ id: tasks.id, title: tasks.title });

  const claims = await db
    .update(taskClaims)
    .set({ status: "rejected" })
    .where(
      and(
        eq(taskClaims.workerGithubLogin, login),
        eq(taskClaims.status, "pending"),
      ),
    )
    .returning({ id: taskClaims.id, taskId: taskClaims.taskId });

  /** Move today's pickups off the UTC day so pickupsToday → 0. */
  const dayStart = utcDayStart();
  const yesterday = new Date(dayStart.getTime() - 60_000);
  const rewind = await db
    .update(taskClaims)
    .set({ createdAt: yesterday })
    .where(
      and(
        eq(taskClaims.workerGithubLogin, login),
        gte(taskClaims.createdAt, dayStart),
        or(
          eq(taskClaims.status, "pending"),
          eq(taskClaims.status, "accepted"),
        ),
      ),
    )
    .returning({ id: taskClaims.id });

  console.log(
    `cleared @${login}: ${open.length} open task(s) → blocked, ${claims.length} pending claim(s) → rejected, ${rewind.length} today pickup(s) rewinded`,
  );
  for (const t of open) {
    console.log(`  task ${t.id} · ${(t.title ?? "").slice(0, 60)}`);
  }

  const after = await getAgentCapacity(login);
  console.log(`after @${login}`, JSON.stringify(after));
}

async function main(): Promise<void> {
  if (!isDatabaseConfigured()) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }
  const logins = process.argv.slice(2);
  const targets = logins.length > 0 ? logins : ["godspowerufot"];
  for (const login of targets) {
    await clearLogin(login);
  }
}

void main()
  .then(() => setTimeout(() => process.exit(0), 50))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
