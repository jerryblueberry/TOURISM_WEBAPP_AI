#!/bin/sh
# Applies the migrations a database is missing. Same command locally, in CI and in production.
# A database made with the old `db push` is adopted once, and only if it already matches the schema.
set -eu
cd "$(dirname "$0")/.."
export PRISMA_HIDE_UPDATE_MESSAGE=1

if out="$(pnpm exec prisma migrate deploy 2>&1)"; then
  echo "$out"
  exit 0
fi
echo "$out"
case "$out" in *P3005*) ;; *) exit 1 ;; esac # P3005: has tables, but no migration history

echo "No migration history yet. Checking that this database matches the schema"
pnpm exec prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code \
  || { echo "This database differs from the schema (see above). Nothing was changed."; exit 1; }
pnpm exec prisma migrate resolve --applied 0_init
pnpm exec prisma migrate deploy
