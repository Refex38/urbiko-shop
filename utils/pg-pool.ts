import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var __globalPgPool: Pool | undefined;
}

export function getPgPool(): Pool {
  if (!global.__globalPgPool) {
    global.__globalPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
    });
  }
  return global.__globalPgPool;
}
