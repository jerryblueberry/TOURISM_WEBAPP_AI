# Lab 11 — Tuning results

Defaults chosen after M2 ingest (131 chunks) and retrieval-only eval (`hit@5 ≈ 0.85` on golden set with `--retrieval-only`).

| Knob | Tried | Chosen | Why |
|------|-------|--------|-----|
| chunk size | 400 / 700 / 1000 | **700** | Balances itinerary days vs overview density |
| overlap | 50 / 100 / 150 | **100** | Keeps section headers across splits |
| top k | 3 / 5 / 8 | **5** | Enough for citations without prompt bloat |
| hybrid | on / off | **on** | Helps abbreviations (EBC) + numbers |
| rerank | on / off | **off** (default) | Enable via `CHATBOT_RERANK=true` when latency allows |
| context header | on / off | **on** | Large quality win for section grounding |
| temperature | 0 / 0.2 / 0.5 | **0.2** | Factual catalog Q&A |
| model | primary env | `GROQ_MODEL` | Keep fallback distinct when quota allows |

Re-run: `cd backend && pnpm chatbot:eval --tag=chunk700 --retrieval-only`
