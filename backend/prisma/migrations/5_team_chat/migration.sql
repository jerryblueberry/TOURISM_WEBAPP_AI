-- Live chat with the team, and marking team answers to check after the page they are about has changed.
ALTER TABLE "ChatSession"
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'BOT',
  ADD COLUMN "visitorName" TEXT,
  ADD COLUMN "visitorEmail" TEXT,
  ADD COLUMN "teamName" TEXT,
  ADD COLUMN "unread" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "requestedAt" TIMESTAMP(3),
  ADD COLUMN "lastMessageAt" TIMESTAMP(3),
  ADD COLUMN "visitorSeenAt" TIMESTAMP(3),
  ADD COLUMN "repliesEmailedAt" TIMESTAMP(3);

UPDATE "ChatSession" s SET "lastMessageAt" = m.at
FROM (SELECT "sessionId", MAX("createdAt") AS at FROM "ChatMessage" GROUP BY "sessionId") m
WHERE m."sessionId" = s.id;

CREATE INDEX "ChatSession_status_unread_idx" ON "ChatSession"("status", "unread");
CREATE INDEX "ChatSession_lastMessageAt_idx" ON "ChatSession"("lastMessageAt");

ALTER TABLE "KnowledgeEntry" ADD COLUMN "checkReason" TEXT;
