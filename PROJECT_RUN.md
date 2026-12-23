# Project run — step by step

| | Local |
|---|--------|
| Site | http://localhost:3000 |
| Admin | http://localhost:3000/admin |
| API health | http://localhost:4000/api/health |
| Postgres | `localhost:5435` (Docker) |
| Admin login | `admin@yatrahimalaya.com` / `admin123456` |

Appointments: [docs/APPOINTMENT_SYSTEM_PLAN.md](./docs/APPOINTMENT_SYSTEM_PLAN.md) · learn [15](./learn/15-appointments.md)

---

## A. First time on this machine (once)

Run these **in order** from the repo root.

### 1) Install deps + create env files

```bash
npx pnpm@9 install
npx pnpm@9 env:setup
```

### 2) Edit secrets (local)

Open `backend/.env` and set at least:

- `JWT_SECRET` — any long random string  
- `GROQ_API_KEY` — required for chatbot answers  
- `DATABASE_URL` — should be:

```text
postgresql://tourism:tourism@localhost:5435/tourism?schema=public
```

Optional: `PUBLIC_UPLOAD_URL=http://localhost:3000/uploads` (same-origin via Next rewrite).

### 3) Start Postgres

```bash
docker compose up -d db
```

Wait until healthy:

```bash
docker compose ps
```

### 4) Schema + chatbot SQL + seed

```bash
npx pnpm@9 db:push
docker compose exec -T db psql -U tourism -d tourism < backend/prisma/sql/chatbot_pgvector.sql
npx pnpm@9 db:seed
npx pnpm@9 db:seed-demo
```

### 5) Chatbot knowledge index (needs GROQ)

```bash
npx pnpm@9 chatbot:ingest
```

### 6) Optional extras

```bash
npx pnpm@9 appointments:seed-hours
npx pnpm@9 appointments:seed-demo
npx pnpm@9 media:seed-demo
npx pnpm@9 rentals:seed-demo
```

### 7) Start the app

```bash
npx pnpm@9 dev
```

Open http://localhost:3000 — admin at `/admin`.

---

## B. Every day after that

```bash
docker compose up -d db
npx pnpm@9 dev
```

That’s it. Skip seed/ingest unless you wiped the DB.

**Stop:** `Ctrl+C` in the terminal, then optionally `docker compose stop db`.

---

## C. If something breaks

### API says can’t reach database / `localhost:5432`

Local Postgres or another app may own `5432`. This project uses **host port 5435**.

```bash
docker compose up -d --force-recreate db
# confirm backend/.env DATABASE_URL uses localhost:5435
```

### Chatbot: `column "tsv" does not exist`

```bash
docker compose exec -T db psql -U tourism -d tourism < backend/prisma/sql/chatbot_pgvector.sql
npx pnpm@9 chatbot:ingest
```

### Port 3000 / 4000 stuck

```bash
lsof -tiTCP:3000 -sTCP:LISTEN | xargs kill
lsof -tiTCP:4000 -sTCP:LISTEN | xargs kill
npx pnpm@9 dev
```

### Fresh empty DB again

Repeat **A.3 → A.5**, then `npx pnpm@9 dev`.

### Split terminals (optional)

```bash
npx pnpm@9 dev:backend    # :4000
npx pnpm@9 dev:frontend   # :3000
```

---

## D. Production (server)

```bash
# edit .env.prod first (never use backend/.env here)
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

**First deploy only**

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend node prisma/seed.js
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend node scripts/seed-demo-content.js
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend node scripts/ingest-chatbot.js
```

More: [DEPLOY.md](./DEPLOY.md)

---

## Contact messages (public form → admin)

- Public form: `/contact` → `POST /api/contact`. Admin inbox: `/admin/messages` (sidebar badge = unread).
- After `db:push`, always re-run the `chatbot_pgvector.sql` command (push drops the generated `tsv` column).
- Email (`backend/.env`, see `backend/.env.example`): `EMAIL_PROVIDER=console` (default, logs only) | `smtp` (Gmail App Password etc. via `EMAIL_HOST/PORT/SECURE/USER/PASS`) | `resend`. Set `INQUIRY_NOTIFY_EMAIL` for the team alert and `PUBLIC_SITE_URL` for the admin link. An explicit provider also sends from local dev; restart the API after changing `.env`.
- Abuse limits: 5 requests/min per IP (burst), 5 messages/hour per IP and 5/day per email (DB-backed), honeypot + too-fast-submit + link-spam checks. Flagged messages land in the **Spam** tab.

---

## AI translation in the admin (EN → FR)

In **Admin → Countries → Add / Edit**, switch the form to **FR** and press **Translate from English**
(per tab) or **Translate all tabs**. It calls `POST /api/translate`, which reuses the chatbot's Groq model, so it
needs `GROQ_API_KEY` in `backend/.env` (no other setup, no DB change). Without the key the buttons show
"The AI translation service is not available right now." Limits: 12 requests/minute per admin. Output is a
draft: review the French text, then save as usual.

## Cheat sheet

```bash
# once
npx pnpm@9 install && npx pnpm@9 env:setup
docker compose up -d db
npx pnpm@9 db:push
docker compose exec -T db psql -U tourism -d tourism < backend/prisma/sql/chatbot_pgvector.sql
npx pnpm@9 db:seed && npx pnpm@9 db:seed-demo
npx pnpm@9 chatbot:ingest

# daily
docker compose up -d db && npx pnpm@9 dev
```
