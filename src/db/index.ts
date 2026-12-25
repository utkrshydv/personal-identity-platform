import 'server-only';

import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { getServerEnv } from '@/lib/env';
import * as schema from './schema';

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __rmtDb?: Database;
};

/**
 * Returns the server-only Drizzle instance, initialized lazily so builds
 * without runtime database credentials still succeed, and cached on globalThis
 * in development to avoid reopening TLS pools across HMR reloads.
 */
export function getDb(): Database {
  if (globalForDb.__rmtDb) {
    return globalForDb.__rmtDb;
  }

  const { DATABASE_URL } = getServerEnv();
  const client = postgres(DATABASE_URL, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });

  const db = drizzle(client, { schema });
  globalForDb.__rmtDb = db;
  return db;
}
