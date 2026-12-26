# Production deploy guide (Docker)

Single-company stack: **Postgres + Express API + Next.js + Caddy + automated backups**.

| Service | Role | Persistence |
|---------|------|-------------|
| `db` | PostgreSQL 16 | volume `pgdata` |
| `backend` | Express + Prisma + local uploads | volume `uploads` → `/data/uploads` |
| `frontend` | Next.js | built image (stateless) |
| `caddy` | reverse proxy / TLS | `caddy_data` |
| `backup` | daily `pg_dump` + uploads tarball | host `./backups` |

---

## Local Docker (full stack)

```bash
cp -n backend/.env.example backend/.env
docker compose up -d --build
# db healthy → backend :4000/healthz → frontend :3000
# optional Caddy on :80:
docker compose --profile proxy up -d

docker compose exec backend node prisma/seed.js
docker compose exec backend node scripts/seed-demo-content.js
```

`docker compose config` should validate. Caddy is opt-in via `--profile proxy` so local runs do not need ports 80/443.

## Local (no Docker for app, Docker optional for DB)

`pnpm` is not required globally — use Corepack or `npx`:

```bash
# enable pnpm once (Node 20+)
corepack enable && corepack prepare pnpm@9.15.9 --activate

# OR always:
npx pnpm@9 install
```

Seed demo content (images + regions/treks):

```bash
# from repo root
node backend/scripts/generate-seed-images.js
node backend/scripts/seed-demo-content.js
# or:
npx pnpm@9 db:seed-demo
```

Dev loop:

```bash
docker compose up -d db          # Postgres only
npx pnpm@9 db:deploy && npx pnpm@9 db:seed && npx pnpm@9 db:seed-demo
npx pnpm@9 --filter @tourism/backend chatbot:ingest
npx pnpm@9 dev
# smoke: curl localhost:4000/api/chatbot/status
```

Chatbot order of operations: **db:deploy → seed → chatbot:ingest → smoke ask**. See [CHATBOT_MASTER_PLAN.md](./CHATBOT_MASTER_PLAN.md) and [learn/04-runbook.md](./learn/04-runbook.md).


---

## Production releases

Push to `main` → GitHub runs the tests, builds both images and tries them out → **approve** in GitHub (Actions → the run →
*Review deployments*) → the VPS downloads the images and switches over. The VPS never builds anything.

`docker/deploy.sh` backs up the database first, starts the new containers beside the live ones, and only then points Caddy at the new version. Visitors keep using the previous site until the new one is healthy. If the new containers fail, the previous site stays up.

Before this admin release, set these in the VPS `.env.prod` (never commit that file):
- `SEED_ADMIN_EMAIL` — the admin inbox
- `SEED_ADMIN_PASSWORD` — at least 12 characters
- `EMAIL_PROVIDER=smtp` plus `EMAIL_USER` and `EMAIL_PASS` (Gmail App Password), so password codes can be sent

Forgot password is at `/admin/forgot-password`. A signed-in admin can change the password at `/admin/change-password`. Both send a 6-digit code only to the admin email.

| On the VPS | |
|---|---|
| Folder | `~/apps/yatrahimalaya` |
| Settings and passwords | `.env.prod` (chmod 600, never in git; names in `.env.prod.example`) |
| Running / previous version | `.current-tag` / `.previous-tag` |
| Backups | `backups/` (daily, plus one before each deploy) |

GitHub → Settings → Environments → `production` holds `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`.

```bash
cd ~/apps/yatrahimalaya
alias dc='IMAGE_TAG=$(cat .current-tag) docker compose -f docker-compose.prod.yml --env-file .env.prod'

dc ps                                            # status
dc logs -f --tail 100 backend                    # or frontend, caddy, db
dc up -d --no-build                              # apply a changed .env.prod
docker/deploy.sh "$(cat .previous-tag)"          # go back one version (code only, not the database)
dc exec backend node scripts/ingest-chatbot.js   # rebuild the chatbot's knowledge
```

Values starting with `NEXT_PUBLIC_` are fixed when the image is built: change them in
`.github/workflows/ci.yml`, not in `.env.prod`.

Caddy gets and renews the HTTPS certificates. It sends `/api/*` to the backend, serves `/uploads/*` from the
`uploads` volume, sends the rest to the frontend, and redirects `yatrahimalaya.com` to `www`.

---

## Changing the database

`backend/prisma/migrations` is the only way the database structure changes, locally and in production. Never use
`prisma db push`: it leaves no record, which is how two databases drift apart.

1. Edit `backend/prisma/schema.prisma`.
2. `npx pnpm@9 db:migrate --name what_changed` writes the migration and applies it locally. Read the SQL.
3. Commit the schema and the migration together. GitHub rejects a schema change without a migration.
4. After approval, the backend applies it on the VPS when it starts. The database is backed up first.

Going back a version restores the code, not the database. So add new columns first, and remove or rename old ones
in a later release, once nothing uses them.

**Structure goes up, content comes down.** Edit live content in the live admin, and never upload the local database.
To work with the live content locally:

```bash
npx pnpm@9 db:pull-production            # add --photos for uploaded photos
```

It asks first, saves your local database to `backups/`, and does not copy customer data or admin logins.

---

## Backups (automated)

### Production (Compose sidecar)

`docker-compose.prod.yml` runs `backup` every 24h (configurable via `BACKUP_INTERVAL_SECONDS`).

Artifacts land on the host in `./backups/`:

- `db-YYYY-MM-DD-HHMM.dump` — Postgres custom format
- `uploads-YYYY-MM-DD-HHMM.tgz` — media volume

Retention: `BACKUP_RETENTION_DAYS` (default 14).

### Dev / one-shot

```bash
# host script
export DATABASE_URL="postgresql://tourism:tourism@localhost:5432/tourism"
./scripts/backup.sh

# or Compose profile
docker compose --profile backup run --rm backup
```

Optional GPG: set `BACKUP_GPG_RECIPIENT`. Off-site: sync `./backups` to S3/B2. Details: [docs/OPS_BACKUPS.md](./docs/OPS_BACKUPS.md).

### Restore (staging first)

```bash
pg_restore -d "$DATABASE_URL" --clean --if-exists backups/db-....dump
tar -xzf backups/uploads-....tgz -C /path/to/restore
```

---

## Uploads (images and PDFs)

Every admin upload goes through one pipeline (`backend/src/modules/media`): the file type is checked by its
bytes, the image is compressed to WebP (quality 82, longest edge 2560px, EXIF/GPS removed) and written to
`/data/uploads`. Typical camera photos end up 60-80% smaller with no visible loss. PDFs (trek documents) are
stored untouched, limit 20 MB. The URL returned by the upload is final, so no background job changes it later.

**Folder layout** (one place decides it: `mediaPaths.js`):

```
uploads/
  countries/nepal/<uuid>.webp
  regions/<slug>/<uuid>.webp
  tours/<slug>/<uuid>.webp        tours/<slug>/seo/<uuid>.webp
  treks/<slug>/<uuid>.webp        treks/<slug>/gallery/…   treks/<slug>/itinerary/…
  travel-info/<slug>/…
  documents/treks/<uuid>.pdf
  <scope>/<yyyy-mm>/<uuid>.webp   (used when the entity has no slug yet)
  seed/                           (demo images, never touched by cleanup)
```

Each trek, tour or country keeps its files in its own folder, so moving storage or removing a deleted item's
files is a folder operation. The database table `MediaAsset` records every file with its `folder`.

**Maintenance** (dry run by default, add `--apply` to change anything):

```bash
EXEC="docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend node scripts/media-maintenance.js"
$EXEC report                      # size per folder, files without a DB row, rows without a file
$EXEC orphans --days=14           # uploads that nothing on the site points to any more
$EXEC orphans --days=14 --strays --apply   # delete them (and stray files with no DB row)
$EXEC optimize --apply            # re-compress older JPEG/WebP uploads in place (URLs unchanged)
```

Run `orphans` (dry run first) every few months. The nightly `backup` container already archives the volume.

---

## Volumes cheat sheet

| Volume / path | Purpose |
|---------------|---------|
| `pgdata` | Database |
| `uploads` | User + seed media (`/data/uploads`) |
| `./backups` | Host-mounted dump archive |
| `data/uploads/seed/` | Committed placeholder images for demo |

---

## Checklist before going live

- [ ] Strong `JWT_SECRET` and `POSTGRES_PASSWORD`
- [ ] `PUBLIC_UPLOAD_URL` / `CORS_ORIGINS` use HTTPS domain
- [ ] DB port not published (prod compose)
- [ ] Backup sidecar healthy; off-site sync configured
- [ ] Monthly restore drill recorded (RTO ≤ 4h)
