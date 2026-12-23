#!/usr/bin/env bash
# Runs on the VPS in the app folder: docker/deploy.sh <image tag>
# Backs up the database, starts the new version, checks it, and goes back to the previous one if it is not healthy.
# Roll back by hand: docker/deploy.sh "$(cat .previous-tag)"
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:?usage: docker/deploy.sh <image tag>}"
[[ "$TAG" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "Invalid tag"; exit 1; }
[ -f .env.prod ] || { echo ".env.prod is missing"; exit 1; }

CURRENT="$(cat .current-tag 2>/dev/null || true)"
dc() { IMAGE_TAG="$1" docker compose -f docker-compose.prod.yml --env-file .env.prod "${@:2}"; }

start() {
  dc "$1" up -d --no-build --remove-orphans --wait --wait-timeout 240 || return 1
  # Kept pages point at the previous version's files
  dc "$1" exec -T backend node scripts/clear-cdn-pages.js || echo "==> Clear the Cloudflare cache by hand"
}

echo "==> Downloading $TAG"
dc "$TAG" pull --quiet backend frontend

echo "==> Backing up the database"
mkdir -p backups
dc "$TAG" up -d --wait db
dc "$TAG" exec -T db pg_dump -U tourism -d tourism -Fc > backups/.predeploy.tmp
mv backups/.predeploy.tmp "backups/predeploy-$(date +%F-%H%M%S).dump"
ls -1t backups/predeploy-*.dump | tail -n +6 | xargs -r rm -f

echo "==> Starting $TAG"
if ! start "$TAG"; then
  dc "$TAG" ps
  dc "$TAG" logs --tail 60 backend frontend
  if [ -n "$CURRENT" ] && [ "$CURRENT" != "$TAG" ]; then
    echo "==> Not healthy. Going back to $CURRENT"
    start "$CURRENT"
  fi
  exit 1
fi

if [ -n "$CURRENT" ] && [ "$CURRENT" != "$TAG" ]; then echo "$CURRENT" > .previous-tag; fi
echo "$TAG" > .current-tag

dc "$TAG" exec -T caddy caddy reload --config /etc/caddy/site/Caddyfile.prod --adapter caddyfile
# Creates the first admin and company record; leaves existing ones unchanged
dc "$TAG" exec -T backend node prisma/seed.js

echo "==> Opening every page and photo size once so the first visitor does not wait"
dc "$TAG" exec -T frontend node -e "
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
  // Two at a time: resizing is heavy and visitors are on the site
  const queue = [...photos];
  const worker = async () => { while (queue.length && Date.now() < stopAt) await open(queue.shift()); };
  await Promise.all([worker(), worker()]);
  console.log(paths.length + ' pages and ' + (photos.size - queue.length) + ' of ' + photos.size + ' photo sizes ready, ' + failed + ' failed');
})().catch((e) => console.log('warm-up skipped:', e.message));
"

# Keep the running and previous versions, remove older ones
KEEP="$TAG $(cat .previous-tag 2>/dev/null || true)"
docker images --format '{{.Repository}}:{{.Tag}}' | { grep '/tourism_webapp_ai-' || true; } | while read -r image; do
  case " $KEEP " in *" ${image##*:} "*) ;; *) docker rmi "$image" >/dev/null 2>&1 || true ;; esac
done
echo "==> $TAG is live"
