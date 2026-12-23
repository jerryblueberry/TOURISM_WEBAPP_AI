/**
 * Wrap generateStaticParams loaders so Docker/CI builds succeed when the API
 * is not reachable at build time (ISR/dynamicParams still serve pages at runtime).
 */
export async function withStaticParams(loader) {
  try {
    const result = await loader();
    return Array.isArray(result) ? result.filter(Boolean) : [];
  } catch (err) {
    console.warn('[generateStaticParams] skipped:', err?.message || err);
    return [];
  }
}
