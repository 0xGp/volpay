/**
 * Self-test: desk notifications insert + list (requires DATABASE_URL).
 * Run: npx --yes tsx lib/notifications/notifications.selftest.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { isDatabaseConfigured } from "@/lib/db";
import {
  createDeskNotification,
  listDeskNotifications,
  markAllDeskNotificationsRead,
} from "@/lib/notifications/notifications";

async function main() {
  let passed = 0;
  let failed = 0;

  function check(label: string, ok: boolean) {
    if (ok) {
      passed += 1;
      console.log(`PASS ${label}`);
    } else {
      failed += 1;
      console.error(`FAIL ${label}`);
    }
  }

  check("DATABASE_URL configured", isDatabaseConfigured());
  if (!isDatabaseConfigured()) {
    console.error("Skip remaining — set DATABASE_URL");
    process.exit(1);
  }

  const created = await createDeskNotification({
    audience: "organiser",
    kind: "proof",
    title: "Worker recorded merged PR",
    body: "selftest · PR #1 · deadbeef… · worker.volpay.eth",
    taskId: "tsk_selftest_pr",
  });
  check("create returns id", Boolean(created.id));
  check("create unread", created.read === false);
  check("create kind proof", created.kind === "proof");

  const listed = await listDeskNotifications("organiser");
  check("list includes created", listed.some((n) => n.id === created.id));

  const updated = await markAllDeskNotificationsRead("organiser");
  check("mark all updates at least the new row", updated >= 1);
  const after = await listDeskNotifications("organiser");
  const marked = after.find((n) => n.id === created.id);
  check("marked row is read", marked?.read === true);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

void main();
