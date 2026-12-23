-- Team answers written in Admin > Chatbot. Same shape as `model KnowledgeEntry` in schema.prisma.
-- Applied by hand because `prisma db push` would drop the generated `tsv` column on "KnowledgeChunk".
CREATE TABLE IF NOT EXISTS "KnowledgeEntry" (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  href TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "KnowledgeEntry_active_category_idx" ON "KnowledgeEntry"(active, category);
