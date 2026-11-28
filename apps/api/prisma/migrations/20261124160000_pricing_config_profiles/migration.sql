-- CreateTable
CREATE TABLE "pricing_config_profiles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Brussels',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_config_profiles_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pricing_config_profiles_sortOrder_idx" ON "pricing_config_profiles"("sortOrder");

-- CreateTable
CREATE TABLE "pricing_config_slots" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL DEFAULT '',
    "hourStart" INTEGER NOT NULL,
    "hourEnd" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EUR',
    "daysOfWeek" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_config_slots_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pricing_config_slots_profileId_sortOrder_idx" ON "pricing_config_slots"("profileId", "sortOrder");

ALTER TABLE "pricing_config_slots" ADD CONSTRAINT "pricing_config_slots_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "pricing_config_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Greenbus rules belong to a profile
ALTER TABLE "greenbus_pricing_rules" ADD COLUMN "profileId" TEXT;
CREATE INDEX "greenbus_pricing_rules_profileId_idx" ON "greenbus_pricing_rules"("profileId");
ALTER TABLE "greenbus_pricing_rules" ADD CONSTRAINT "greenbus_pricing_rules_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "pricing_config_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed default profile + migrate legacy currency slots
INSERT INTO "pricing_config_profiles" ("id", "name", "description", "sortOrder", "isActive", "timezone", "updatedAt")
VALUES ('profile_normal_day', 'Normal day', 'Default weekday-style schedule', 0, true, 'Europe/Brussels', CURRENT_TIMESTAMP);

INSERT INTO "pricing_config_slots" ("id", "profileId", "sortOrder", "label", "hourStart", "hourEnd", "currency", "daysOfWeek", "isActive", "updatedAt")
SELECT
  "id",
  'profile_normal_day',
  "sortOrder",
  "label",
  "hourStart",
  "hourEnd",
  "currency",
  ARRAY[]::INTEGER[],
  "isActive",
  CURRENT_TIMESTAMP
FROM "currency_schedule_rules";

UPDATE "greenbus_pricing_rules" SET "profileId" = 'profile_normal_day' WHERE "profileId" IS NULL;

-- If no currency rows existed, ensure one EUR all-day slot
INSERT INTO "pricing_config_slots" ("id", "profileId", "sortOrder", "label", "hourStart", "hourEnd", "currency", "daysOfWeek", "isActive", "updatedAt")
SELECT 'slot_default_allday', 'profile_normal_day', 0, 'All day', 0, 24, 'EUR', ARRAY[]::INTEGER[], true, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "pricing_config_slots" WHERE "profileId" = 'profile_normal_day');

DROP TABLE "currency_schedule_rules";