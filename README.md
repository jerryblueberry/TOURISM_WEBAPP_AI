# Yatra Himalaya (Tourism WebApp)

Single-company tourism site for **Yatra Himalaya**.

| Folder | Role |
|--------|------|
| `frontend/` | Next.js 15 — public site + admin UI (`:3000`) |
| `backend/` | Express + Prisma + PostgreSQL + uploads (`:4000`) |
| `packages/shared/` | Shared Zod schemas & constants |
| `data/uploads/` | Local media (gitignored; Docker volume in prod) |

Branding lives in `CompanySettings`.

**Run this project (local + production commands):** **[PROJECT_RUN.md](./PROJECT_RUN.md)**  
**Appointments (planned):** [docs/APPOINTMENT_SYSTEM_PLAN.md](./docs/APPOINTMENT_SYSTEM_PLAN.md) · learn [15](./learn/15-appointments.md)  
Also: [CHATBOT_MASTER_PLAN.md](./CHATBOT_MASTER_PLAN.md) · [docs/CHATBOT_RAG.md](./docs/CHATBOT_RAG.md) · [learn/](./learn/) · VPS detail [DEPLOY.md](./DEPLOY.md).

---

## Prerequisites

- **Node.js 20+**
- **Docker Desktop** (for Postgres / full stack)
- Package manager: use `npx pnpm@9 …` (no global install required), or:

```bash
corepack enable && corepack prepare pnpm@9.15.9 --activate
```

---

## Environment files (do this first)

Never commit real `.env` files. One command creates all missing copies (won’t overwrite existing):

```bash
npx pnpm@9 env:setup
# or: bash scripts/setup-env.sh
```

| File | Used by | Purpose |
|------|---------|---------|
| `.env` | Dev Docker Compose / tooling | Local defaults from `.env.example` |
| `backend/.env` | Local API + **dev** Docker backend | DB, JWT, uploads, Groq/chatbot |
| `frontend/.env.local` | Next.js local | `NEXT_PUBLIC_*` for the browser |
| `.env.prod` | **Prod** Docker only | VPS secrets — never reuse `backend/.env` in prod |

### Dev — edit after setup

`backend/.env` (required for API):

```env
DATABASE_URL=postgresql://tourism:tourism@localhost:5435/tourism?schema=public
JWT_SECRET=change-me-to-a-long-random-secret
UPLOAD_DIR=data/uploads
PUBLIC_UPLOAD_URL=http://localhost:4000/uploads
CORS_ORIGINS=http://localhost:3000
PORT=4000
GROQ_API_KEY=          # optional chatbot
CHATBOT_VECTOR_BACKEND=pgvector
CHATBOT_MODE=rag
```

`frontend/.env.local` defaults already point at `http://localhost:4000`.

### Prod — edit `.env.prod` before deploy

Set at least: `POSTGRES_PASSWORD`, `JWT_SECRET`, `SITE_ADDRESS`, `PUBLIC_UPLOAD_URL`, `CORS_ORIGINS`, `NEXT_PUBLIC_*`, and optional `GROQ_API_KEY`. Set `SEED_ADMIN_PASSWORD` too: it becomes your first admin login.

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

---

## Path A — Recommended local day-to-day

**Docker = database only.** Frontend + backend run on your machine (fastest edit loop).

### Step 1 — Install deps

```bash
cd "/path/to/Tourism_WebApp"
npx pnpm@9 install
```

### Step 2 — Start Postgres (pgvector image)

```bash
docker compose up -d db
# wait until healthy:
docker compose ps
```

DB defaults: user/password/db = `tourism` · host `localhost:5435` (Compose maps container `5432` → host `5435`)

### Step 3 — Schema + seed

```bash
npx pnpm@9 db:push
npx pnpm@9 db:seed

# demo regions/treks + seed images (recommended once):
npx pnpm@9 db:seed-demo
# same as:
#   node backend/scripts/generate-seed-images.js
#   node backend/scripts/seed-demo-content.js
```

### Step 4 — Chatbot index (optional)

```bash
# once per fresh DB — pgvector indexes
psql "postgresql://tourism:tourism@localhost:5435/tourism" \
  -f backend/prisma/sql/chatbot_pgvector.sql

# needs GROQ_API_KEY in backend/.env for live answers
npx pnpm@9 chatbot:ingest
```

### Step 5 — Run frontend + backend

From **repo root** (both together):

```bash
npx pnpm@9 dev
```

| Service | URL |
|---------|-----|
| Site + admin | http://localhost:3000 |
| API health | http://localhost:4000/api/health |
| Chatbot status | http://localhost:4000/api/chatbot/status |

Or separately (two terminals):

```bash
# terminal 1
npx pnpm@9 dev:backend
# → uses scripts/dev-api.mjs (clears a stale :4000 before watch)

# terminal 2
npx pnpm@9 dev:frontend
```

Local-only admin (from seed): `admin@yatrahimalaya.com` / `admin123456`

---

## Path B — Full Docker stack (app + DB)

Use when you want containers for everything (closer to prod shape).

```bash
cp -n backend/.env.example backend/.env
# edit JWT_SECRET / GROQ_API_KEY in backend/.env

docker compose up -d --build
# db → backend :4000 → frontend :3000

# first-time seed
docker compose exec backend node prisma/seed.js
docker compose exec backend node scripts/seed-demo-content.js

# chatbot (optional)
docker compose exec backend node scripts/ingest-chatbot.js

# optional reverse proxy on :80
docker compose --profile proxy up -d
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:4000 |
| Caddy (profile `proxy`) | http://localhost |

Compose wires `DATABASE_URL` to host `db` inside the network. Uploads persist in the `uploads` volume; vectors in `vectorstore`.

Stop:

```bash
docker compose down
# keep DB/uploads volumes: omit -v
```

---

## Path C — Production (VPS)

```bash
cp .env.prod.example .env.prod
# set POSTGRES_PASSWORD, JWT_SECRET, SITE_ADDRESS, NEXT_PUBLIC_*, GROQ_API_KEY

docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Full checklist (DNS, TLS, backups, seed): **[DEPLOY.md](./DEPLOY.md)**.

---

## Everyday commands

```bash
# install
npx pnpm@9 install

# DB
docker compose up -d db
npx pnpm@9 db:push
npx pnpm@9 db:seed
npx pnpm@9 db:seed-demo

# dev
npx pnpm@9 dev                 # API + Next together
npx pnpm@9 dev:backend         # API only (:4000)
npx pnpm@9 dev:frontend        # Next only (:3000)

# chatbot
npx pnpm@9 chatbot:ingest
curl -s http://localhost:4000/api/chatbot/status

# Docker shortcuts
npx pnpm@9 docker:dev          # compose up --build
npx pnpm@9 docker:prod         # prod compose + .env.prod
```

---

## Troubleshooting

**Port 4000 already in use / “Failed running src/server.js”**

Usually a leftover API from a previous `npm run dev`. Backend `dev` now frees a stale Tourism API on that port. If it still sticks:

```bash
lsof -tiTCP:4000 -sTCP:LISTEN | xargs kill
cd backend && npm run dev
```

**Sharp / libvips duplicate warning**

Root `pnpm.overrides` pins `sharp@0.34.5`. After pulling changes: `npx pnpm@9 install`.

**Chatbot answers empty / “not configured”**

1. `GROQ_API_KEY` set in `backend/.env`
2. Restart backend
3. Run `npx pnpm@9 chatbot:ingest`
4. Check `curl -s http://localhost:4000/api/chatbot/status`

**Frontend cannot reach API**

Confirm backend is up, then that `NEXT_PUBLIC_API_URL` (or default) is `http://localhost:4000/api`. Restart Next after changing `frontend/.env.local`.

**DB connection refused**

```bash
docker compose up -d db
docker compose ps   # db should be healthy
```

---

## Architecture notes

- One company, one content graph (no multi-tenant `tenantId`)
- Branding via `GET/PATCH /api/company` → CSS variables on the frontend
- Local uploads under `data/uploads/` (or Docker volume `/data/uploads`)

## Git remote

`https://github.com/jerryblueberry/TOURISM_WEBAPP_AI.git`
