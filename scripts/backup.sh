#!/usr/bin/env bash
set -euo pipefail
# Encrypted-ready backup: pg_dump + uploads archive + retention prune.
# Env: DATABASE_URL, BACKUP_DIR, UPLOADS_DIR, BACKUP_RETENTION_DAYS (default 14)
# Optional: BACKUP_GPG_RECIPIENT for encryption.

STAMP=$(date +%F-%H%M)
BACKUP_DIR=${BACKUP_DIR:-./backups}
UPLOADS_DIR=${UPLOADS_DIR:-./data/uploads}
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-14}
mkdir -p "$BACKUP_DIR"

echo "Dumping database..."
pg_dump "$DATABASE_URL" -Fc -f "$BACKUP_DIR/db-$STAMP.dump"

echo "Archiving uploads..."
if [[ -d "$UPLOADS_DIR" ]]; then
  tar -czf "$BACKUP_DIR/uploads-$STAMP.tgz" -C "$(dirname "$UPLOADS_DIR")" "$(basename "$UPLOADS_DIR")"
else
  echo "WARN: uploads dir missing ($UPLOADS_DIR) — skipped"
fi

GPG_RECIPIENT="${BACKUP_GPG_RECIPIENT:-${GPG_RECIPIENT:-}}"
if [[ -n "${GPG_RECIPIENT}" ]]; then
  gpg --encrypt --recipient "$GPG_RECIPIENT" "$BACKUP_DIR/db-$STAMP.dump"
  [[ -f "$BACKUP_DIR/uploads-$STAMP.tgz" ]] && gpg --encrypt --recipient "$GPG_RECIPIENT" "$BACKUP_DIR/uploads-$STAMP.tgz"
  rm -f "$BACKUP_DIR/db-$STAMP.dump" "$BACKUP_DIR/uploads-$STAMP.tgz"
  echo "Encrypted backups written to $BACKUP_DIR"
else
  echo "Backups written (unencrypted) to $BACKUP_DIR — set BACKUP_GPG_RECIPIENT for encryption"
fi

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f \( -name 'db-*.dump' -o -name 'uploads-*.tgz' -o -name '*.gpg' \) -mtime +"$RETENTION_DAYS" -delete 2>/dev/null || true

echo "RPO target: 24h | RTO target: 4h — document restore drill monthly."
