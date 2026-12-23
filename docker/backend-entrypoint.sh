#!/bin/sh
set -eu

# Seed media into the uploads volume (idempotent — never overwrite user files).
if [ -d /app/seed-uploads ]; then
  mkdir -p /data/uploads/seed
  cp -rn /app/seed-uploads/. /data/uploads/seed/ 2>/dev/null || true
fi

cd /app/backend
# Stops here if a migration fails, so deploy.sh goes back to the previous version
sh scripts/migrate.sh

exec node src/server.js
