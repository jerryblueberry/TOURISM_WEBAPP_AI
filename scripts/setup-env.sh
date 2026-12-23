#!/usr/bin/env bash
# Idempotent env bootstrap (never overwrites existing secret files).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

copy_n() {
  local src="$1" dest="$2"
  if [[ -f "$dest" ]]; then
    echo "keep  $dest"
  else
    cp "$src" "$dest"
    echo "create $dest  ← $src"
  fi
}

copy_n .env.example .env
copy_n backend/.env.example backend/.env
copy_n frontend/.env.example frontend/.env.local
copy_n .env.prod.example .env.prod

echo
echo "Dev Docker:  docker compose --env-file .env up -d --build"
echo "             (API also reads backend/.env)"
echo "Prod Docker: fill secrets in .env.prod, then:"
echo "  docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build"
echo
echo "Edit before use:"
echo "  backend/.env   → JWT_SECRET, GROQ_API_KEY (local API / chatbot)"
echo "  .env.prod      → POSTGRES_PASSWORD, JWT_SECRET, SITE_ADDRESS, GROQ_API_KEY"
