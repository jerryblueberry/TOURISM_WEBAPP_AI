# Lab 12 — LLM LoRA (conceptual Colab outline)

**Not used in production** — Groq hosts fixed models; this lab teaches **when** LoRA helps (style/format) vs **RAG** (facts).

## Outline

1. **Dataset** — 200–500 synthetic (instruction, answer) pairs in trekking tone *without* factual claims (or with cited sources only).
2. **Base model** — small open-weight instruct model (7B class) on Colab T4/A100.
3. **PEFT LoRA** — `r=16`, `alpha=32`, target `q_proj,v_proj`; 1–3 epochs.
4. **Eval** — same `golden.jsonl` **refusal** and **faithfulness** — expect no gain on fact questions without RAG.
5. **Lesson** — LoRA memorizes tone; RAG supplies Everest altitude. Production: **Groq + RAG**.

## Notebook sections (headings only)

```text
## 0. Imports (transformers, peft, datasets)
## 1. Load JSONL instructions
## 2. Tokenize + chat template
## 3. LoRA config + Trainer
## 4. Save adapter weights
## 5. Qualitative samples (same prompt, base vs adapter)
## 6. Decision table: ship adapter? → No for Yatra prod
```

## Check yourself

1. Why is LoRA not deployed to this Express backend?
2. What eval metric would improve if only tone changed?
3. Risk of LoRA on factual Q&A without retrieval?