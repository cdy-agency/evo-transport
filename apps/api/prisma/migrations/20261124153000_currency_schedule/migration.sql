-- AlterTable
ALTER TABLE "pricing_settings" ADD COLUMN "currencyAutoEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "pricing_settings" ADD COLUMN "currencyTimezone" TEXT NOT NULL DEFAULT 'Europe/Brussels';

-- CreateTable
CREATE TABLE "currency_schedule_rules" (
    "id" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL DEFAULT '',
    "hourStart" INTEGER NOT NULL,
    "hourEnd" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EUR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "currency_schedule_rules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "currency_schedule_rules_sortOrder_idx" ON "currency_schedule_rules"("sortOrder");