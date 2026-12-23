/**
 * Build RAG vector index from published content.
 * Usage:
 *   node scripts/ingest-chatbot.js
 *   node scripts/ingest-chatbot.js --full
 *   node scripts/ingest-chatbot.js --entity=trek
 */
import { ingestKnowledge } from '../src/modules/chatbot/ingest.js';

const full = process.argv.includes('--full');
const entityArg = process.argv.find((a) => a.startsWith('--entity='));
const entityTypes = entityArg ? [entityArg.slice('--entity='.length)] : undefined;

const result = await ingestKnowledge({ full, entityTypes });
console.log(JSON.stringify(result, null, 2));
process.exit(0);
