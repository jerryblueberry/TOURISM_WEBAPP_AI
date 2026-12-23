# Operations: backups and restore drills

## Objectives

| Metric | Target | Notes |
|--------|--------|--------|
| **RPO** (max data loss) | 24 hours | Daily `pg_dump` + uploads archive |
| **RTO** (time to restore service) | 4 hours | Staging restore drill monthly |

## What gets backed up

1. **PostgreSQL** — custom-format dump (`pg_dump -Fc`).
2. **Uploads** — tarball of the media volume / `UPLOADS_DIR` (default `./data/uploads`).

## How to run

### Production (automated)

`docker-compose.prod.yml` starts a `backup` sidecar that loops every `BACKUP_INTERVAL_SECONDS` (default 86400) and writes to host `./backups`, pruning files older than `BACKUP_RETENTION_DAYS` (default 14).

### One-shot / local

```bash
export DATABASE_URL="postgresql://tourism:tourism@localhost:5432/tourism"
export UPLOADS_DIR="./data/uploads"
export BACKUP_DIR="./backups"
# optional encryption:
export BACKUP_GPG_RECIPIENT="ops@example.com"
./scripts/backup.sh

# or via Compose (dev stack):
docker compose --profile backup run --rm backup
```

## Off-site sync

- Sync `./backups` to object storage (S3, B2, etc.) with versioning.
- Restrict bucket IAM to a backup role; enable SSE-KMS or client-side GPG.
- Keep at least **14 daily** and **3 monthly** retention tiers off-site.

## Monthly restore drill (staging)

1. Provision empty staging DB and uploads volume.
2. Copy latest backup from object storage (decrypt if GPG).
3. `pg_restore -d "$STAGING_DATABASE_URL" --clean --if-exists db.dump`
4. `tar -xzf uploads-....tgz -C /data`
5. Smoke-test login, trek page, media URL, chatbot ask.
6. Record duration and issues (actual RTO).

## Incident checklist

- [ ] Identify last good backup timestamp (RPO window).
- [ ] Stop writes to production DB if corruption suspected.
- [ ] Restore to a new instance first; validate before cutover.
- [ ] Rotate secrets if backup exposure suspected.
