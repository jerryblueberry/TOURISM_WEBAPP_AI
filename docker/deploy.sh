#!/usr/bin/env bash
# Runs on the VPS in the app folder: docker/deploy.sh <image tag>
# Backs up the database, starts the new version beside the live one, then switches traffic.
# The previous site keeps answering until the new containers are healthy.
# Roll back by hand: docker/deploy.sh "$(cat .previous-tag)"
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:?usage: docker/deploy.sh <image tag>}"
[[ "$TAG" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "Invalid tag"; exit 1; }
[ -f .env.prod ] || { echo ".env.prod is missing"; exit 1; }

CURRENT="$(cat .current-tag 2>/dev/null || true)"
dc() { IMAGE_TAG="$1" docker compose -f docker-compose.prod.yml --env-file .env.prod "${@:2}"; }
dc_next() { IMAGE_TAG="$1" docker compose -f docker-compose.prod.yml --env-file .env.prod --profile next "${@:2}"; }

write_upstreams() {
  local api="$1" web="$2"
  cat > docker/upstreams.caddy <<EOF
# Live upstreams. deploy.sh points these at the new containers, then back at backend and frontend.
(api_upstream) {
  reverse_proxy ${api} {
    header_up X-Forwarded-For {client_ip}
  }
}

(web_upstream) {
  reverse_proxy ${web}
}
EOF
}

reload_caddy() {
  dc "${CURRENT:-$TAG}" exec -T caddy caddy reload --config /etc/caddy/site/Caddyfile.prod --adapter caddyfile
}

warm() {
  local service="$1"
  dc_next "$TAG" exec -T "$service" node -e "
const base = 'http://127.0.0.1:3000';
const stopAt = Date.now() + 5 * 60 * 1000;
(async () => {
  const xml = await (await fetch(base + '/sitemap.xml')).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname);
  const photos = new Set();
  let failed = 0;
  const open = async (path) => {
    const r = await fetch(base + path, { headers: { accept: 'image/webp,*/*' } });
    const body = await r.arrayBuffer();
    if (!r.ok) { failed++; console.log(r.status, path); }
    return body;
  };
  for (const path of paths) {
    const html = Buffer.from(await open(path)).toString();
    for (const m of html.matchAll(/\/_next\/image\?url=[^\s\x22\\\\]+/g)) if (m[0].includes('q=')) photos.add(m[0].replaceAll('&amp;', '&'));
  }
  const queue = [...photos];
  const worker = async () => { while (queue.length && Date.now() < stopAt) await open(queue.shift()); };
  await Promise.all([worker(), worker()]);
  console.log(paths.length + ' pages and ' + (photos.size - queue.length) + ' of ' + photos.size + ' photo sizes ready, ' + failed + ' failed');
})().catch((e) => console.log('warm-up skipped:', e.message));
" || true
}

stop_next() {
  dc_next "$TAG" rm -sf backend_next frontend_next >/dev/null 2>&1 || true
}

start_live() {
  dc "$1" up -d --no-build --remove-orphans --wait --wait-timeout 240
}

echo "==> Downloading $TAG"
dc "$TAG" pull --quiet backend frontend
dc_next "$TAG" pull --quiet backend_next frontend_next

echo "==> Backing up the database"
mkdir -p backups
dc "$TAG" up -d --wait db
dc "$TAG" exec -T db pg_dump -U tourism -d tourism -Fc > backups/.predeploy.tmp
mv backups/.predeploy.tmp "backups/predeploy-$(date +%F-%H%M%S).dump"
ls -1t backups/predeploy-*.dump | tail -n +6 | xargs -r rm -f

if [ -z "$CURRENT" ]; then
  echo "==> First start of $TAG"
  write_upstreams backend:4000 frontend:3000
  if ! start_live "$TAG"; then
    dc "$TAG" ps
    dc "$TAG" logs --tail 60 backend frontend
    exit 1
  fi
else
  echo "==> Starting $TAG beside $CURRENT"
  dc "$CURRENT" up -d --no-build --no-recreate db caddy
  stop_next
  if ! dc_next "$TAG" up -d --no-build --no-deps --wait --wait-timeout 240 backend_next frontend_next; then
    dc_next "$TAG" ps
    dc_next "$TAG" logs --tail 60 backend_next frontend_next
    stop_next
    echo "==> New version did not become healthy. $CURRENT is still live."
    exit 1
  fi

  echo "==> Warming the new pages while $CURRENT stays live"
  warm frontend_next
  # Trek galleries load while scrolling, so their photos are not in the page code that `warm` reads.
  # Every public gallery is prepared in all its sizes here.
  dc_next "$TAG" exec -T backend_next node scripts/warm-gallery-photos.js || true

  echo "==> Sending visitors to the new version"
  write_upstreams backend-next:4000 frontend-next:3000
  reload_caddy

  if ! dc "$TAG" up -d --no-build --no-deps --wait --wait-timeout 240 backend frontend; then
    echo "==> New live containers failed. Keeping the warmed version in front."
    dc "$TAG" ps
    dc "$TAG" logs --tail 60 backend frontend
    exit 1
  fi

  write_upstreams backend:4000 frontend:3000
  reload_caddy
  stop_next
fi

# Kept pages point at the previous version's files
dc "$TAG" exec -T backend node scripts/clear-cdn-pages.js || echo "==> Clear the Cloudflare cache by hand"

if [ -n "$CURRENT" ] && [ "$CURRENT" != "$TAG" ]; then echo "$CURRENT" > .previous-tag; fi
echo "$TAG" > .current-tag

# Creates the first admin, or moves the one admin onto SEED_ADMIN_EMAIL. Later runs leave the password unchanged.
dc "$TAG" exec -T backend node prisma/seed.js

# Keep the running and previous versions, remove older ones
KEEP="$TAG $(cat .previous-tag 2>/dev/null || true)"
docker images --format '{{.Repository}}:{{.Tag}}' | { grep '/tourism_webapp_ai-' || true; } | while read -r image; do
  case " $KEEP " in *" ${image##*:} "*) ;; *) docker rmi "$image" >/dev/null 2>&1 || true ;; esac
done
echo "==> $TAG is live"
