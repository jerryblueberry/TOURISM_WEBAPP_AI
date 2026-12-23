import { getChatbotConfig } from './config.js';
import { ChatbotError, ChatbotErrorCode } from './errors.js';

const buckets = new Map();

export function assertRateLimit(key) {
  const limit = getChatbotConfig().rateLimitPerMin;
  const now = Date.now();
  const windowMs = 60_000;
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.start > windowMs) {
    bucket = { start: now, count: 0 };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new ChatbotError(ChatbotErrorCode.RATE_LIMITED, 'Too many requests. Please wait a minute.', 429);
  }
}
