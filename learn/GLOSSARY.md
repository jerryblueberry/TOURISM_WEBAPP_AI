# Glossary (one-liners)

Add terms as you complete milestones. Definitions assume **Yatra Himalaya** trek RAG.

| Term | Meaning |
|------|---------|
| **ANN** | Approximate Nearest Neighbor — fast vector search that may miss exact brute-force winner |
| **Chunk** | Small text segment indexed separately for precise retrieval |
| **contentHash** | Fingerprint of chunk text; skip re-embed if unchanged |
| **CONTEXT** | Delimited retrieved passages injected into the LLM prompt |
| **Cosine similarity** | Dot product of unit vectors; measures angle, not length |
| **Cross-encoder rerank** | Second model scores (query, chunk) pairs for better top-k |
| **Embedding** | Fixed-size float vector representing text meaning |
| **Faithfulness** | Answer supported by retrieved context (eval metric) |
| **FTS** | Full-text search via Postgres `tsvector` / GIN |
| **Golden set** | Curated Q&A file for regression eval (`golden.jsonl`) |
| **Grounding** | Policy: answer only from provided context |
| **Groq** | Hosted LLM inference API (not embeddings / not FT) |
| **HITL** | Human-in-the-loop confirmation before side effects |
| **HNSW** | Graph-based ANN index used by pgvector |
| **Hybrid search** | Combine dense vector + sparse keyword rankings |
| **Ingest** | Load DB content → chunk → embed → upsert index |
| **k / top-k** | Number of chunks retrieved for generation |
| **LangGraph** | Stateful agent graphs with checkpoints and tools |
| **LCEL** | LangChain Expression Language pipe composition |
| **MiniLM** | Small sentence transformer family; 384-d default here |
| **MMR** | Diversify results by penalizing near-duplicate chunks |
| **pgvector** | Postgres extension storing `vector(n)` columns |
| **RAG** | Retrieval-Augmented Generation |
| **RRF** | Reciprocal Rank Fusion — merge ranked lists without score normalization |
| **SSE** | Server-Sent Events — one-way HTTP stream for tokens |
| **VectorStore** | Interface: upsert, search, delete, stats (`pg` + `memory` impls) |
| **Xenova** | ONNX runtime in Node for local transformers models |
| **Appointment** | Timed office/consult booking (name, email, phone, startsAt) |
| **Slot rule** | Weekly template that generates bookable day/hour windows |
| **Capacity** | How many overlapping CONFIRMED/REQUESTED bookings a slot allows |
| **Hold** | Short TTL lock on a slot while the traveler confirms in chat |