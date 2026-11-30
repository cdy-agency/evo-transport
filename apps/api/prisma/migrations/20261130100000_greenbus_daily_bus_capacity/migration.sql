-- Greenbus fleet: max shuttle buses bookable per calendar day
ALTER TABLE "pricing_settings"
ADD COLUMN IF NOT EXISTS "greenbusDailyBusCapacity" INTEGER NOT NULL DEFAULT 2;