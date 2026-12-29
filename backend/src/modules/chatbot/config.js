import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../../..');

const boolFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((v) => {
    if (typeof v === 'boolean') return v;
    return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
  });

const chatbotEnvSchema = z.object({
  GROQ_API_KEY: z.string().optional().default(''),
  GROQ_MODEL: z.string().min(1).default('openai/gpt-oss-20b'),
  GROQ_FALLBACK_MODEL: z.string().min(1).default('openai/gpt-oss-20b'),
  EMBEDDING_MODEL: z.string().min(1).default('Xenova/all-MiniLM-L6-v2'),
  EMBEDDING_DIMS: z.coerce.number().int().positive().default(384),
  CHATBOT_VECTOR_DIR: z.string().optional().default('data/vectorstore'),
  CHATBOT_VECTOR_BACKEND: z.enum(['pgvector', 'memory']).default('pgvector'),
  CHATBOT_TOP_K: z.coerce.number().int().min(1).max(20).default(5),
  CHATBOT_RERANK: boolFromEnv.default(false),
  CHATBOT_RERANK_MODEL: z.string().default('Xenova/ms-marco-MiniLM-L-6-v2'),
  CHATBOT_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).max(120).default(20),
  CHATBOT_MODE: z.enum(['rag', 'agent']).default('rag'),
  CHATBOT_CHUNK_SIZE: z.coerce.number().int().min(200).max(2000).default(700),
  CHATBOT_CHUNK_OVERLAP: z.coerce.number().int().min(0).max(500).default(100),
  CHATBOT_SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.25),
  CHATBOT_MEMORY_WINDOW: z.coerce.number().int().min(2).max(20).default(6),
  CHATBOT_CACHE_TTL_SEC: z.coerce.number().int().min(0).max(3600).default(120),
  LANGSMITH_TRACING: boolFromEnv.default(false),
  LANGSMITH_API_KEY: z.string().optional().default(''),
  LANGFUSE_PUBLIC_KEY: z.string().optional().default(''),
  LANGFUSE_SECRET_KEY: z.string().optional().default(''),
});

/**
 * The backup has to be a different model: Groq's limits are per model, so the same one would be just as busy.
 */
function backupModel(main, backup) {
  if (backup !== main) return backup;
  return main === 'openai/gpt-oss-120b' ? 'openai/gpt-oss-20b' : 'openai/gpt-oss-120b';
}

let cached;

/**
 * Zod-validated chatbot configuration. Call once at boot.
 * Does not require GROQ_API_KEY (ask routes return LLM_UNAVAILABLE instead).
 */
export function loadChatbotConfig(envSource = process.env) {
  const parsed = chatbotEnvSchema.safeParse(envSource);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid chatbot configuration: ${details}`);
  }

  const e = parsed.data;
  const vectorDir = e.CHATBOT_VECTOR_DIR
    ? path.isAbsolute(e.CHATBOT_VECTOR_DIR)
      ? e.CHATBOT_VECTOR_DIR
      : path.resolve(rootDir, e.CHATBOT_VECTOR_DIR)
    : path.join(rootDir, 'data/vectorstore');

  cached = {
    groqApiKey: e.GROQ_API_KEY,
    groqModel: e.GROQ_MODEL,
    groqFallbackModel: backupModel(e.GROQ_MODEL, e.GROQ_FALLBACK_MODEL),
    embeddingModel: e.EMBEDDING_MODEL,
    embeddingDims: e.EMBEDDING_DIMS,
    vectorDir,
    vectorBackend: e.CHATBOT_VECTOR_BACKEND,
    topK: e.CHATBOT_TOP_K,
    rerank: e.CHATBOT_RERANK,
    rerankModel: e.CHATBOT_RERANK_MODEL,
    rateLimitPerMin: e.CHATBOT_RATE_LIMIT_PER_MIN,
    mode: e.CHATBOT_MODE,
    chunkSize: e.CHATBOT_CHUNK_SIZE,
    chunkOverlap: e.CHATBOT_CHUNK_OVERLAP,
    similarityThreshold: e.CHATBOT_SIMILARITY_THRESHOLD,
    memoryWindow: e.CHATBOT_MEMORY_WINDOW,
    cacheTtlSec: e.CHATBOT_CACHE_TTL_SEC,
    langsmithTracing: e.LANGSMITH_TRACING,
    langsmithApiKey: e.LANGSMITH_API_KEY,
    langfusePublicKey: e.LANGFUSE_PUBLIC_KEY,
    langfuseSecretKey: e.LANGFUSE_SECRET_KEY,
  };
  return cached;
}

export function getChatbotConfig() {
  if (!cached) return loadChatbotConfig();
  return cached;
}

/** Test helper: clear memoized config */
export function resetChatbotConfig() {
  cached = undefined;
}
