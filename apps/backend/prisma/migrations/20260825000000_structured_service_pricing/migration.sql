-- Structured Greenbus / Greentaxi pricing (admin-editable)
ALTER TABLE "pricing_settings" ADD COLUMN "greenbusBaseFare" DECIMAL(12,2) NOT NULL DEFAULT 350;
ALTER TABLE "pricing_settings" ADD COLUMN "greenbusMinimumFare" DECIMAL(12,2);
ALTER TABLE "pricing_settings" ADD COLUMN "greenbusPricePerMin" DECIMAL(12,4) NOT NULL DEFAULT 0.30;
ALTER TABLE "pricing_settings" ADD COLUMN "greenbusPlatformCost" DECIMAL(12,2) NOT NULL DEFAULT 50;
ALTER TABLE "pricing_settings" ADD COLUMN "greenbusExtraKmRate" DECIMAL(12,4) NOT NULL DEFAULT 2.5;
ALTER TABLE "pricing_settings" ADD COLUMN "greenbusExtraKmMaxCap" DECIMAL(12,2) NOT NULL DEFAULT 350;

ALTER TABLE "pricing_settings" ADD COLUMN "greentaxiBaseFare" DECIMAL(12,2) NOT NULL DEFAULT 50;
ALTER TABLE "pricing_settings" ADD COLUMN "greentaxiMinimumFare" DECIMAL(12,2);
ALTER TABLE "pricing_settings" ADD COLUMN "greentaxiPricePerMin" DECIMAL(12,4) NOT NULL DEFAULT 0.30;
ALTER TABLE "pricing_settings" ADD COLUMN "greentaxiPlatformCost" DECIMAL(12,2) NOT NULL DEFAULT 10;
ALTER TABLE "pricing_settings" ADD COLUMN "greentaxiExtraKmRate" DECIMAL(12,4) NOT NULL DEFAULT 2.5;
ALTER TABLE "pricing_settings" ADD COLUMN "greentaxiExtraKmMaxCap" DECIMAL(12,2) NOT NULL DEFAULT 50;
