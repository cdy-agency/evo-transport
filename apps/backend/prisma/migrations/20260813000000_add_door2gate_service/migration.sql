-- Door2Gate car service + seasonal Door2Gate pricing

CREATE TYPE "ServiceType" AS ENUM ('SHUTTLE_BUS', 'DOOR2GATE');
CREATE TYPE "RideMode" AS ENUM ('PRIVATE', 'SHARED');

ALTER TABLE "bookings" ADD COLUMN "serviceType" "ServiceType" NOT NULL DEFAULT 'SHUTTLE_BUS';
ALTER TABLE "bookings" ADD COLUMN "rideMode" "RideMode";

CREATE INDEX "bookings_serviceType_idx" ON "bookings"("serviceType");

ALTER TABLE "pricing_settings" ADD COLUMN "door2GatePrivateSpringPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 2.00;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GatePrivateSummerPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 2.25;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GatePrivateAutumnPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 2.00;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GatePrivateWinterPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 1.90;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GateSharedSpringPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 1.55;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GateSharedSummerPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 1.75;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GateSharedAutumnPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 1.55;
ALTER TABLE "pricing_settings" ADD COLUMN "door2GateSharedWinterPricePerKm" DECIMAL(12,4) NOT NULL DEFAULT 1.45;
