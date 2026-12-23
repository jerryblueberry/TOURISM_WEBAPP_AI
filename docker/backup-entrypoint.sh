#!/bin/sh
set -eu

# Automated Postgres + uploads backup inside Compose.
# Env: DATABASE_URL, BACKUP_DIR (/backups), UPLOADS_DIR (/data/uploads),
#      BACKUP_RETENTION_DAYS (default 14), BACKUP_INTERVAL_SECONDS (default 86400).
#      Set BACKUP_ONCE=1 for a single run (CI / manual).

STAMP=$(date +%F-%H%M)
BACKUP_DIR=${BACKUP_DIR:-/backups}
UPLOADS_DIR=${UPLOADS_DIR:-/data/uploads}
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-14}
INTERVAL=${BACKUP_INTERVAL_SECONDS:-86400}

mkdir -p "$BACKUP_DIR"

run_backup() {
  STAMP=$(date +%F-%H%M)
  echo "[backup] starting $STAMP"
  pg_dump "$DATABASE_URL" -Fc -f "$BACKUP_DIR/db-$STAMP.dump"
  if [ -d "$UPLOADS_DIR" ]; then
    tar -czf "$BACKUP_DIR/uploads-$STAMP.tgz" -C "$(dirname "$UPLOADS_DIR")" "$(basename "$UPLOADS_DIR")"
  else
    echo "[backup] uploads dir missing — skipped"
  fi
  # prune old dumps
  find "$BACKUP_DIR" -type f \( -name 'db-*.dump' -o -name 'uploads-*.tgz' -o -name '*.gpg' \) -mtime +"$RETENTION_DAYS" -delete 2>/dev/null || true
  echo "[backup] complete $STAMP (retain ${RETENTION_DAYS}d)"
}

if [ "${BACKUP_ONCE:-0}" = "1" ]; then
  run_backup
  exit 0
fi

# Loop for long-running backup sidecar
while true; do
  run_backup || echo "[backup] failed at $(date -Iseconds)"
  sleep "$INTERVAL"
done
