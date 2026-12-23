# Lab 12b — Embedding fine-tune (Python)

Optional. **Keep stock `Xenova/all-MiniLM-L6-v2` unless eval proves a clear gain.**

## Goal

Improve retrieval on **Nepali placenames, trek aliases, and FAQ paraphrases** without changing LLM.

## Steps

1. **Export pairs** from `backend/eval/golden.jsonl` + trek chunks:
   - Positive: `(question, correct_chunk_text)`
   - Negative: `(question, random_other_chunk)` — in-batch negatives OK for small sets.

2. **Environment** (local or Colab):
   ```bash
   python -m venv .venv && source .venv/bin/activate
   pip install sentence-transformers datasets torch
   ```

3. **Train** (sketch):
   ```python
   from sentence_transformers import SentenceTransformer, InputExample, losses
   from torch.utils.data import DataLoader

   model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
   train_examples = [InputExample(texts=[q, p], label=1.0) for q, p in pairs]
   loader = DataLoader(train_examples, shuffle=True, batch_size=16)
   loss = losses.MultipleNegativesRankingLoss(model)
   model.fit(train_objectives=[(loader, loss)], epochs=2, warmup_steps=100)
   model.save("output/mini-trek-ft")
   ```

4. **Export for Node** — convert to ONNX compatible with `@xenova/transformers` (or benchmark in Python only first).

5. **Re-ingest** — full embed all chunks with new model; `EMBEDDING_DIMS` must still be **384** for this architecture.

6. **Eval** — `pnpm chatbot:eval --tag=embed-ft-v1`; compare hit@5 to baseline in `learn/labs/11-tuning-results.md`.

7. **Decision** — ship only if hit@5 ↑ ≥ agreed threshold **and** latency acceptable.

## Repo touchpoints

- Config: `backend/src/modules/chatbot/config.js` → `EMBEDDING_MODEL`
- Ingest: `backend/src/modules/chatbot/ingest/` (batch embed)
- Store: `backend/src/modules/chatbot/stores/pgvectorStore.js`

## Safety

- Do not commit trained weights to git; use artifact storage or local path in `.env` (gitignored).

## Check yourself

1. Why re-ingest after embedding model change?
2. What metric gates keeping the new model?
3. Difference between embedding FT and LoRA?