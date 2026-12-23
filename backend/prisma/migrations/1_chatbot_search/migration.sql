-- Run after prisma db push / migrate. Requires CREATE EXTENSION vector.
CREATE EXTENSION IF NOT EXISTS vector;

-- Ensure KnowledgeChunk has generated tsvector + HNSW (Prisma cannot express these fully)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'KnowledgeChunk' AND column_name = 'tsv'
  ) THEN
    ALTER TABLE "KnowledgeChunk"
      ADD COLUMN tsv tsvector
      GENERATED ALWAYS AS (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))) STORED;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS kc_embedding_hnsw
  ON "KnowledgeChunk" USING hnsw (embedding vector_cosine_ops);

CREATE INDEX IF NOT EXISTS kc_tsv_gin ON "KnowledgeChunk" USING gin (tsv);
CREATE INDEX IF NOT EXISTS kc_entity ON "KnowledgeChunk" ("entityType", "entityId");
CREATE INDEX IF NOT EXISTS kc_slug ON "KnowledgeChunk" (slug);
CREATE INDEX IF NOT EXISTS kc_content_hash ON "KnowledgeChunk" ("contentHash");
