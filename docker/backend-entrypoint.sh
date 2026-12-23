#!/bin/sh
set -eu

# Seed media into the uploads volume (idempotent — never overwrite user files).
if [ -d /app/seed-uploads ]; then
  mkdir -p /data/uploads/seed
  cp -rn /app/seed-uploads/. /data/uploads/seed/ 2>/dev/null || true
fi

cd /app/backend
pnpm exec prisma generate

# The chatbot's search column and indexes cannot be described in schema.prisma, so `db push` sees them as
# unknown. Drop the generated column first (it holds no original data), push, then rebuild it.
echo 'ALTER TABLE IF EXISTS "KnowledgeChunk" DROP COLUMN IF EXISTS tsv;' \
  | pnpm exec prisma db execute --stdin --schema prisma/schema.prisma
pnpm exec prisma db push --skip-generate
pnpm exec prisma db execute --file prisma/sql/chatbot_pgvector.sql --schema prisma/schema.prisma

exec node src/server.js
