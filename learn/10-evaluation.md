# M10 — Evaluation harness

**Milestone:** M10 — Evaluation

---

## What & why

Without **golden questions**, tuning is guesswork. Eval measures **retrieval** (hit@k, MRR), **generation** (faithfulness, relevance), **refusal** accuracy, and **latency/tokens**. CI can fail regressions.

---

## Where in the code

| Piece | Path |
|-------|------|
| Golden set | `backend/eval/golden.jsonl` (≥40 rows) |
| Baseline | `backend/eval/baseline.md` (M0) |
| Script | `pnpm chatbot:eval` → `backend/scripts/eval-chatbot.js` (target) |
| Runs archive | `backend/eval/runs/` |
| Judge | optional second LLM call with rubric |
| Retrieval under test | `retrieval/retriever.js` |

**golden.jsonl shape (target):** `{ "id", "question", "expectedSlugs", "mustRefuse", "tags" }`

---

## How it works

```
for each golden item:
  retrieve → score hit@k / MRR
  generate → judge faithfulness vs retrieved context
  aggregate → JSON report + threshold gate
```

Tag runs: `pnpm chatbot:eval --tag=chunk700` after M11 experiments.

---

## Try it

```bash
cd backend && pnpm chatbot:eval
```

Compare to `eval/baseline.md` from M0 — same questions should improve or stay grounded.

---

## Break it

- Shrink golden set to 3 items → metrics swing wildly (why ≥40).
- Change chunk size without re-ingest → retrieval metrics drop.

---

## Check yourself

1. What is hit@5?
2. Difference between faithfulness and relevance?
3. Where are eval runs stored?
4. What triggers CI failure?
5. Why keep `mustRefuse` items in golden set?

---

## Further reading

- RAGAS metrics (conceptual)
- [`learn/11-tuning.md`](./11-tuning.md)