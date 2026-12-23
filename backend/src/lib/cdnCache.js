/**
 * Cloudflare keeps copies of the public pages close to visitors (see `headers()` in frontend/next.config.mjs).
 * This removes those copies; photos and site files stay. Does nothing until both settings are present.
 * @returns {Promise<boolean>} whether the pages were cleared
 */
export async function clearCdnPages({ env = process.env, request = fetch } = {}) {
  const zone = env.CLOUDFLARE_ZONE_ID;
  const token = env.CLOUDFLARE_PURGE_TOKEN;
  if (!zone || !token) return false;
  const res = await request(`https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tags: ['page'] }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Cloudflare answered HTTP ${res.status}`);
  return true;
}
