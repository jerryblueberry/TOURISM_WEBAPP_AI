#!/usr/bin/env bash
# Replaces the content of the LOCAL database with a copy of the live site's, so both show the same treks, tours and pages.
# Only reads from production. Customer data (bookings, messages, chats) and admin logins are never copied.
#
#   pnpm db:pull-production            database only; photos load from the live site
#   pnpm db:pull-production --photos   also download the photos and use the local copies
set -euo pipefail
cd "$(dirname "$0")/.."

VPS="${VPS:-sajan@37.60.252.58}"
VPS_DB="${VPS_DB:-yatrahimalaya-db-1}"
VPS_BACKEND="${VPS_BACKEND:-yatrahimalaya-backend-1}"
LOCAL_DB="${LOCAL_DB:-tourism_webapp-db-1}"
LIVE_UPLOADS="https://www.yatrahimalaya.com/uploads"
LOCAL_UPLOADS="${LOCAL_UPLOADS:-http://localhost:4000/uploads}"

PRIVATE=(Inquiry ContactMessage Booking Appointment AppointmentHold RentalRequest RentalLine
  ChatSession ChatMessage ChatFeedback ChatLog Admin StaffInvite AuditLog ContentRevision _prisma_migrations)
HISTORY='select migration_name from _prisma_migrations where finished_at is not null order by 1'

live() { ssh "$VPS" "$1"; }
here() { docker exec -i "$LOCAL_DB" "$@"; }

PHOTO_LINKS="$LIVE_UPLOADS"
if [ "${1:-}" = --photos ]; then PHOTO_LINKS="$LOCAL_UPLOADS"; fi

echo "==> Comparing database versions"
if ! diff <(live "docker exec $VPS_DB psql -U tourism -d tourism -Atc '$HISTORY'") <(here psql -U tourism -d tourism -Atc "$HISTORY"); then
  echo "Local and production are on different database versions. Deploy, or run 'pnpm db:deploy', first."
  exit 1
fi

if [ "${YES:-}" != 1 ]; then
  read -r -p "This replaces your LOCAL content and clears local test bookings and messages. Type yes to continue: " answer
  [ "$answer" = yes ] || exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

echo "==> Saving your local database first"
mkdir -p backups
saved="backups/local-before-pull-$(date +%F-%H%M%S).dump"
here pg_dump -U tourism -d tourism -Fc > "$saved"

echo "==> Reading content from production"
skip=""
for table in "${PRIVATE[@]}"; do skip+=" --exclude-table='public.\"$table\"'"; done
live "docker exec $VPS_DB pg_dump -U tourism -d tourism -n public --data-only --no-owner --disable-triggers$skip" \
  | sed "s#$LIVE_UPLOADS#$PHOTO_LINKS#g" > "$work/content.sql"
grep -q 'PostgreSQL database dump complete' "$work/content.sql" || { echo "The copy is incomplete. Nothing was changed."; exit 1; }
for table in "${PRIVATE[@]}"; do
  if grep -Eq "^COPY public\.\"?$table\"? " "$work/content.sql"; then
    echo "Private table $table is in the copy. Stopped; nothing was changed."
    exit 1
  fi
done

echo "==> Replacing local content (all or nothing)"
{
  # Admin logins and the migration history stay as they are
  echo "DO \$\$ BEGIN EXECUTE (SELECT 'TRUNCATE ' || string_agg(format('%I.%I', schemaname, tablename), ', ')
    FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('Admin', '_prisma_migrations')); END \$\$;"
  cat "$work/content.sql"
} | here psql -U tourism -d tourism -q -v ON_ERROR_STOP=1 --single-transaction -o /dev/null

if [ "${1:-}" = --photos ]; then
  echo "==> Downloading photos"
  mkdir -p data/uploads
  live "docker exec $VPS_BACKEND tar cz -C /data/uploads ." | tar xz -C data/uploads
fi

echo "Done. Your previous local database is in $saved"
