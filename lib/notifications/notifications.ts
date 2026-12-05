/**
 * Live desk notifications (organiser / worker) in Postgres.
 */
import { desc, eq } from "drizzle-orm";
import { deskNotifications, type DeskNotificationRow } from "@/db/schema";
import { db } from "@/lib/db";
import type { MockNotification, NotificationKind } from "@/lib/mock/data";

/**
 * Maps a DB notification into the UI mock shape.
 */
export function notificationRowToMock(row: DeskNotificationRow): MockNotification {
  return {
    id: row.id,
    at: row.createdAt.toISOString(),
    kind: row.kind as NotificationKind,
    title: row.title,
    body: row.body,
    taskId: row.taskId ?? undefined,
    read: row.read,
  };
}

/**
 * Creates a desk notification for organiser or worker.
 */
export async function createDeskNotification(input: {
  audience: "organiser" | "worker";
  kind: NotificationKind;
  title: string;
  body: string;
  taskId?: string;
}): Promise<MockNotification> {
  const id = `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const [row] = await db
    .insert(deskNotifications)
    .values({
      id,
      audience: input.audience,
      kind: input.kind,
      title: input.title,
      body: input.body,
      taskId: input.taskId ?? null,
      read: false,
      createdAt: new Date(),
    })
    .returning();
  if (!row) throw new Error("Failed to insert notification");
  return notificationRowToMock(row);
}

/**
 * Lists notifications for a desk audience (newest first).
 */
export async function listDeskNotifications(
  audience: "organiser" | "worker",
): Promise<MockNotification[]> {
  const rows = await db
    .select()
    .from(deskNotifications)
    .where(eq(deskNotifications.audience, audience))
    .orderBy(desc(deskNotifications.createdAt));
  return rows.map(notificationRowToMock);
}
