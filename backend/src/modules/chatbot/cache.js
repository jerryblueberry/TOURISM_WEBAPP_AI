import { getChatbotConfig } from './config.js';

const store = new Map();

function normalizeKey(question, trekSlug, pagePath) {
  return `${String(question).toLowerCase().replace(/\s+/g, ' ').trim()}::${trekSlug || ''}::${pagePath || ''}`;
}

export function getCachedAnswer(question, trekSlug, pagePath) {
  const ttl = getChatbotConfig().cacheTtlSec;
  if (!ttl) return null;
  const key = normalizeKey(question, trekSlug, pagePath);
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expires) {
    store.delete(key);
    return null;
  }
  return hit.value;
}

export function setCachedAnswer(question, trekSlug, value, pagePath) {
  const ttl = getChatbotConfig().cacheTtlSec;
  if (!ttl) return;
  store.set(normalizeKey(question, trekSlug, pagePath), {
    value,
    expires: Date.now() + ttl * 1000,
  });
  if (store.size > 500) {
    const first = store.keys().next().value;
    store.delete(first);
  }
}

/** Forget remembered answers, so edits to the knowledge base show up immediately. */
export function clearAnswerCache() {
  store.clear();
}
