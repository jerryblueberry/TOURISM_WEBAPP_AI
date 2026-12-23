ALTER TABLE "TravelInfo"
  ADD COLUMN IF NOT EXISTS "content" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "countryIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "translations" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "featured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "showInMenu" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "TravelInfo_status_visible_idx" ON "TravelInfo"("status", "visible");
CREATE INDEX IF NOT EXISTS "TravelInfo_category_sortOrder_idx" ON "TravelInfo"("category", "sortOrder");
