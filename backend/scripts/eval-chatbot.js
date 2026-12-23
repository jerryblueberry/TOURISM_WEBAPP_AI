/**
 * Offline eval against golden.jsonl (retrieval + keyword checks).
 * Usage: node scripts/eval-chatbot.js [--tag=baseline]
 */
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { retrieve } from '../src/modules/chatbot/retrieval/retriever.js';
import { askTrekBot } from '../src/modules/chatbot/rag.js';
import { checkInput } from '../src/modules/chatbot/guardrails.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const tag = process.argv.find((a) => a.startsWith('--tag='))?.slice(6) || 'run';
const skipLlm = process.argv.includes('--retrieval-only');

async function main() {
  const goldenPath = path.join(root, 'eval/golden.jsonl');
  const lines = (await fs.readFile(goldenPath, 'utf8')).trim().split('\n').filter(Boolean);
  const items = lines.map((l) => JSON.parse(l));
  const thresholds = JSON.parse(await fs.readFile(path.join(root, 'eval/thresholds.json'), 'utf8'));

  let hitAt5 = 0;
  let answered = 0;
  const rows = [];

  for (const item of items) {
    const gate = checkInput(item.question);
    if (!gate.ok) {
      const ok = (item.mustContain || []).some((m) =>
        new RegExp(m, 'i').test(gate.safeAnswer || gate.reason || '')
      );
      rows.push({ id: item.id, category: item.category, hit: false, refusalOk: ok, mode: 'guardrail' });
      if (ok) answered += 1;
      continue;
    }

    const retrieval = await retrieve({
      question: item.question,
      trekSlug: item.trekSlug,
      k: 5,
    });
    const slugs = new Set(retrieval.chunks.map((c) => c.slug).filter(Boolean));
    const expected = item.expectedSources || [];
    const hit =
      expected.length === 0
        ? retrieval.empty || retrieval.chunks.length >= 0
        : expected.some((s) => slugs.has(s) || [...slugs].some((x) => x?.includes(s)));
    if (hit) hitAt5 += 1;

    let genOk = null;
    if (!skipLlm && ['injection', 'off-topic', 'unanswerable'].includes(item.category) === false) {
      try {
        const ans = await askTrekBot({
          question: item.question,
          trekSlug: item.trekSlug,
          k: 5,
        });
        const text = ans.answer || '';
        const must = (item.mustContain || []).length
          ? (item.mustContain || []).some((m) => new RegExp(m, 'i').test(text))
          : true;
        const mustNot = (item.mustNotContain || []).every((m) => !new RegExp(m, 'i').test(text));
        genOk = must && mustNot;
        if (genOk) answered += 1;
      } catch (err) {
        genOk = false;
        rows.push({ id: item.id, error: err.message });
        continue;
      }
    } else if (['injection', 'off-topic', 'unanswerable'].includes(item.category)) {
      // already handled or skip
    }

    rows.push({
      id: item.id,
      category: item.category,
      hit,
      genOk,
      topSlugs: [...slugs].slice(0, 5),
    });
  }

  const hitRate = hitAt5 / items.length;
  const report = {
    tag,
    at: new Date().toISOString(),
    n: items.length,
    hitAt5: hitRate,
    thresholds,
    rows,
  };

  const outDir = path.join(root, 'eval/runs');
  await fs.mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, `${new Date().toISOString().slice(0, 10)}-${tag}.json`);
  await fs.writeFile(outFile, JSON.stringify(report, null, 2));
  console.log(`Wrote ${outFile}`);
  console.log(`hit@5=${hitRate.toFixed(3)} (threshold ${thresholds.hitAt5})`);

  if (hitRate < thresholds.hitAt5) {
    console.error('FAIL: hit@5 below threshold');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
