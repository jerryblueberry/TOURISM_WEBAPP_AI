# Database roles (tourism_owner / tourism_app)

Local shortcut (as current superuser `tourism`):

```bash
cd backend && pnpm db:roles && pnpm db:rls
```

Manual setup — run once as Postgres superuser before enabling RLS in production:

```sql
CREATE ROLE tourism_owner LOGIN PASSWORD 'change-me';
CREATE ROLE tourism_app LOGIN PASSWORD 'change-me';
GRANT CONNECT ON DATABASE tourism TO tourism_owner, tourism_app;
GRANT USAGE ON SCHEMA public TO tourism_owner, tourism_app;

-- After prisma migrate deploy as tourism_owner:
ALTER DATABASE tourism OWNER TO tourism_owner;
-- Reassign table ownership as needed, then:
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO tourism_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO tourism_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tourism_app;
```

Runtime `DATABASE_URL` should use **tourism_app**.
Migrations use **tourism_owner**.

Apply policies:

```bash
cd backend && pnpm db:rls
```

Set `ENABLE_RLS=true` so API paths use `SET LOCAL app.tenant_id`.

Fail-closed: when `app.tenant_id` is unset, RLS returns **zero rows**.
