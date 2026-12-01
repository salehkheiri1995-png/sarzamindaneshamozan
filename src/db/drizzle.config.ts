import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim();
const useSsl =
  process.env.DATABASE_SSL === 'true'
    ? true
    : process.env.DATABASE_SSL === 'false'
      ? false
      : databaseUrl
        ? !/localhost|127\.0\.0\.1/i.test(databaseUrl)
        : false;

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: databaseUrl
    ? {
        url: databaseUrl,
        ssl: useSsl ? { rejectUnauthorized: false } : false,
      }
    : (() => {
        const sqlHost = process.env.SQL_HOST;
        const sqlDbName = process.env.SQL_DB_NAME;
        const user = process.env.SQL_ADMIN_USER ?? process.env.SQL_USER;
        const password = process.env.SQL_ADMIN_PASSWORD ?? process.env.SQL_PASSWORD;

        if (!sqlHost || !sqlDbName || !user || !password) {
          throw new Error(
            'Database config missing. Set DATABASE_URL, or set SQL_HOST, SQL_DB_NAME, and SQL_ADMIN_USER/SQL_USER + SQL_ADMIN_PASSWORD/SQL_PASSWORD.'
          );
        }

        return {
          host: sqlHost,
          user,
          password,
          database: sqlDbName,
          ssl: useSsl,
        };
      })(),
  verbose: true,
});
