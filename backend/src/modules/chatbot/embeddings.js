import { Embeddings } from '@langchain/core/embeddings';
import { env, pipeline } from '@xenova/transformers';
import { getChatbotConfig } from './config.js';

// Docker points this at a volume so the model is not downloaded again after every deploy
if (process.env.TRANSFORMERS_CACHE) env.cacheDir = process.env.TRANSFORMERS_CACHE;

/**
 * Local embeddings via Xenova (ONNX). Groq has no embeddings API.
 */
class LocalMiniLMEmbeddings extends Embeddings {
  #extractorPromise;

  constructor(fields = {}) {
    super(fields);
    this.modelName = fields.modelName || getChatbotConfig().embeddingModel;
  }

  async #getExtractor() {
    if (!this.#extractorPromise) {
      this.#extractorPromise = pipeline('feature-extraction', this.modelName);
    }
    return this.#extractorPromise;
  }

  async #embedOne(text) {
    const extractor = await this.#getExtractor();
    const output = await extractor(String(text || ''), { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  }

  embedDocuments(texts) {
    return Promise.all(texts.map((t) => this.#embedOne(t)));
  }

  embedQuery(text) {
    return this.#embedOne(text);
  }
}

let embeddings;

export function getEmbeddings() {
  if (!embeddings) {
    embeddings = new LocalMiniLMEmbeddings({
      modelName: getChatbotConfig().embeddingModel,
    });
  }
  return embeddings;
}

export async function warmEmbeddings() {
  const e = getEmbeddings();
  await e.embedQuery('warmup');
  return true;
}

export async function embedBatch(texts, batchSize = 32) {
  const e = getEmbeddings();
  const out = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const t0 = Date.now();
    const vectors = await e.embedDocuments(slice);
    out.push(...vectors);
    console.log(`[embeddings] batch ${i / batchSize + 1}: ${slice.length} docs in ${Date.now() - t0}ms`);
  }
  return out;
}
