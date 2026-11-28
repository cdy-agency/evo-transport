CREATE TYPE "GreenbusPricingRuleType" AS ENUM ('WEEKDAY_TIME_WINDOW', 'WEEKEND_DURATION_TIER', 'WEEKEND_OVERTIME');

CREATE TABLE "greenbus_pricing_rules" (
    "id" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "ruleType" "GreenbusPricingRuleType" NOT NULL,
    "priceEur" DECIMAL(12,2) NOT NULL,
    "timeStart" TEXT,
    "timeEnd" TEXT,
    "maxDurationHours" DECIMAL(6,2),
    "weekendTierHours" DECIMAL(6,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "greenbus_pricing_rules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "greenbus_pricing_rules_sortOrder_idx" ON "greenbus_pricing_rules"("sortOrder");