/**
 * Shared Postgres client + Drizzle instance (server-only).
 */
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

const globalForDb = globalThis as unknown as {
  volpaySql?: ReturnType<typeof postgres>;
  volpayDb?: PostgresJsDatabase<typeof schema>;
};

/**
 * Lazily creates a postgres.js client from DATABASE_URL.
 * Inputs: process.env.DATABASE_URL. Outputs: sql client. Errors: throws if unset.
 */
function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!globalForDb.volpaySql) {
    globalForDb.volpaySql = postgres(url, { max: 10 });
  }
  return globalForDb.volpaySql;
}

/**
 * Lazily creates the Drizzle DB bound to Volpay schema.
 */
export function getDb(): PostgresJsDatabase<typeof schema> {
  if (!globalForDb.volpayDb) {
    globalForDb.volpayDb = drizzle(getSql(), { schema });
  }
  return globalForDb.volpayDb;
}

/** Alias for call sites that prefer `db` naming. */
export const db = new Proxy({} as PostgresJsDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
});

/**
 * Whether a database URL is configured (for graceful UI fallback messaging).
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}
