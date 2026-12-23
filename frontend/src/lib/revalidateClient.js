/**
 * Best-effort cache refresh for the public site after an admin saves or deletes something.
 * Public pages are cached for up to an hour; this makes edits show up straight away.
 * Never throws and never blocks the admin: a failed refresh only means the old page lasts a bit longer.
 *
 * @param {{ tags?: string[], paths?: string[] }} targets
 */
export function revalidatePublic({ tags = [], paths = [] } = {}) {
  const calls = [...tags.map((tag) => ({ tag })), ...paths.map((path) => ({ path }))];
  return Promise.allSettled(
    calls.map((body) =>
      fetch('/api/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true,
      })
    )
  );
}
