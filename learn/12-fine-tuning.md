# M12 — Fine-tuning (honest scope)

**Milestone:** M12 — Fine-tuning track

---

## What & why

**Groq does not host fine-tuning.** Production stays **RAG + prompts + retrieval tuning**. M12 teaches **when FT helps** vs when **better chunks** win, and runs **optional labs**: embedding fine-tune (sentence-transformers → ONNX) and **conceptual LoRA** for LLMs.

---

## Where in the code

| Track | Path |
|-------|------|
| Production path | `rag.js`, `retrieval/`, `generation/` — no FT weights |
| Eval comparison | `backend/eval/`, `learn/labs/11-tuning-results.md` |
| Embedding lab | `learn/labs/12-embedding-finetune/README.md` |
| LoRA outline | `learn/labs/12-llm-lora.md` |

---

## How it works

| Approach | When to use | Yatra decision |
|----------|-------------|----------------|
| RAG + hybrid | Facts change (prices, dates) | **Primary** |
| Prompt / tuning (M11) | Cheap gains | **Default** |
| Embedding FT | Domain vocabulary gap (Nepali placenames) | **Lab only if eval proves gain** |
| LLM LoRA | Style/format without retrieval | **Conceptual only** |

Decision table: if answer errors are **retrieval misses** → fix ingest/chunks; if **format** only → prompt; if **semantic gap** → try embedding FT lab.

---

## Try it

1. Complete M10 eval baseline.
2. Follow `learn/labs/12-embedding-finetune/README.md` with a tiny pair dataset.
3. Re-export ONNX → point `EMBEDDING_MODEL` at local path **only in dev** if metrics improve.

---

## Break it

- Fine-tune on 10 pairs → overfits; eval on held-out golden set fails.
- Replace production embedder without re-ingest all chunks → dimension/hash chaos.

---

## Check yourself

1. Why is Groq FT out of scope?
2. Retrieval miss vs generation hallucination — different fixes?
3. What metric proves embedding FT worth keeping?
4. What does LoRA adapt without full model copy?
5. Where is the lab documented vs production code?

---

## Further reading

- [`learn/labs/12-llm-lora.md`](./labs/12-llm-lora.md)
- sentence-transformers training docs