-- AlterTable
ALTER TABLE "pricing_config_profiles" ADD COLUMN "greenbusTariffsSeededAt" TIMESTAMP(3);

-- Profiles that already have Greenbus rules: treat as configured (no auto-reseed on empty save)
UPDATE "pricing_config_profiles" p
SET "greenbusTariffsSeededAt" = CURRENT_TIMESTAMP
WHERE EXISTS (
  SELECT 1 FROM "greenbus_pricing_rules" g WHERE g."profileId" = p.id
);