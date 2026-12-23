/**
 * Lab 01 — Cosine similarity on 384-d vectors (M1)
 *
 * Production embeddings use Xenova/all-MiniLM-L6-v2 → 384 floats, L2-normalized
 * (see backend/src/modules/chatbot/embeddings.js). When vectors are unit length,
 * cosine similarity equals the dot product.
 *
 * This script uses random 384-d vectors so it runs without downloading the ONNX model.
 * After embeddings warm in the backend, you can compare scores to real chunk pairs.
 *
 * Run: node learn/labs/01-cosine.js
 */

/** @param {number} n */
function randomVector(n) {
  const v = Array.from({ length: n }, () => Math.random() * 2 - 1);
  return normalize(v);
}

/** @param {number[]} v */
function normalize(v) {
  const mag = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / mag);
}

/** @param {number[]} a @param {number[]} b */
function cosineSimilarity(a, b) {
  if (a.length !== b.length) throw new Error(`dim mismatch ${a.length} vs ${b.length}`);
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

const DIMS = 384; // EMBEDDING_DIMS default in config.js

const sentences = [
  'Everest Classic Trek reaches high altitude.',
  'The trek to Everest base camp is challenging.',
  'Best pizza toppings include pepperoni.',
  'Annapurna Circuit duration is about three weeks.',
  'Weather in the Himalayas changes quickly.',
];

// Bag-of-words-ish demo: hash tokens into 384 buckets (NOT production — MiniLM is neural)
function trivialEmbed(text) {
  const v = new Array(DIMS).fill(0);
  for (const token of text.toLowerCase().split(/\W+/).filter(Boolean)) {
    let h = 0;
    for (let i = 0; i < token.length; i++) h = (h * 31 + token.charCodeAt(i)) >>> 0;
    v[h % DIMS] += 1;
  }
  return normalize(v);
}

const embeddings = sentences.map(trivialEmbed);

console.log('Cosine similarity matrix (trivial 384-d embed, not MiniLM)\n');
for (let i = 0; i < sentences.length; i++) {
  const row = [];
  for (let j = 0; j < sentences.length; j++) {
    row.push(cosineSimilarity(embeddings[i], embeddings[j]).toFixed(3));
  }
  console.log(`[${i}] ${sentences[i].slice(0, 42)}…`);
  console.log(`    ${row.join('  ')}\n`);
}

const a = randomVector(DIMS);
const b = randomVector(DIMS);
const c = [...a];
console.log('Random unit vectors (sanity):');
console.log('  cos(a,a) =', cosineSimilarity(a, a).toFixed(3), '(expect ~1)');
console.log('  cos(a,b) =', cosineSimilarity(a, b).toFixed(3), '(expect ~0)');
console.log('  cos(a,c) =', cosineSimilarity(a, c).toFixed(3), '(same copy → 1)');

console.log('\nNext: run backend ingest and inspect real MiniLM vectors in pgvector (M1).');