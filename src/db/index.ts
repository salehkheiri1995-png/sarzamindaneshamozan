import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const shouldUseSsl = (connectionString: string) => {
  if (process.env.DATABASE_SSL === 'false') return false;
  if (process.env.DATABASE_SSL === 'true') return { rejectUnauthorized: false } as const;
  if (/localhost|127\.0\.0\.1/i.test(connectionString)) return false;
  return { rejectUnauthorized: false } as const;
};

export const createPool = () => {
  if (!global._postgresPool) {
    const databaseUrl = process.env.DATABASE_URL?.trim();

    if (databaseUrl) {
      global._postgresPool = new Pool({
        connectionString: databaseUrl,
        ssl: shouldUseSsl(databaseUrl),
        max: 10,
        connectionTimeoutMillis: 15000,
      });
    } else {
      const sqlHost = process.env.SQL_HOST;
      const sqlUser = process.env.SQL_USER;
      const sqlPassword = process.env.SQL_PASSWORD;
      const sqlDbName = process.env.SQL_DB_NAME;

      if (!sqlHost || !sqlUser || !sqlPassword || !sqlDbName) {
        throw new Error(
          'Database config missing. Set DATABASE_URL, or set SQL_HOST, SQL_USER, SQL_PASSWORD, and SQL_DB_NAME.'
        );
      }

      global._postgresPool = new Pool({
        host: sqlHost,
        user: sqlUser,
        password: sqlPassword,
        database: sqlDbName,
        max: 10,
        connectionTimeoutMillis: 15000,
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
