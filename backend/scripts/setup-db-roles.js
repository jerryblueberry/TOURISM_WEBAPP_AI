/**
 * Create tourism_owner / tourism_app roles for RLS enforcement.
 * Postgres image default user is superuser (bypasses RLS) — app should use tourism_app.
 *
 * Usage: node scripts/setup-db-roles.js
 * Requires connection as a superuser (default tourism in local compose).
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL required');

const ownerPass = process.env.DB_OWNER_PASSWORD || 'tourism_owner';
const appPass = process.env.DB_APP_PASSWORD || 'tourism_app';

const client = new pg.Client({ connectionString: url });
await client.connect();

async function ensureRole(name, password) {
  const exists = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [name]);
  if (!exists.rowCount) {
    await client.query(`CREATE ROLE ${name} LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE`);
    console.log('created role', name);
  } else {
    await client.query(`ALTER ROLE ${name} WITH LOGIN PASSWORD '${password}' NOSUPERUSER`);
    console.log('updated role', name);
  }
}

await ensureRole('tourism_owner', ownerPass);
await ensureRole('tourism_app', appPass);

await client.query('GRANT CONNECT ON DATABASE tourism TO tourism_owner, tourism_app');
await client.query('GRANT USAGE ON SCHEMA public TO tourism_owner, tourism_app');
await client.query('GRANT ALL ON SCHEMA public TO tourism_owner');
await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO tourism_app');
await client.query('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO tourism_app');
await client.query(
  'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tourism_app'
);
await client.query(
  'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO tourism_app'
);

// Ensure app can see future tables owned by current user
const tables = await client.query(`
  SELECT tablename FROM pg_tables WHERE schemaname = 'public'
`);
for (const { tablename } of tables.rows) {
  await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "${tablename}" TO tourism_app`);
  await client.query(`GRANT ALL ON TABLE "${tablename}" TO tourism_owner`);
}

console.log(`
OK roles ready.
Use for runtime:
  DATABASE_URL=postgresql://tourism_app:${appPass}@localhost:5432/tourism?schema=public
Use for migrations:
  DATABASE_URL=postgresql://tourism_owner:${ownerPass}@localhost:5432/tourism?schema=public
Then: ENABLE_RLS=true
`);

await client.end();
