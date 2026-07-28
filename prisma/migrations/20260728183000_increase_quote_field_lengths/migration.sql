-- Increase quote/vehicle column lengths to avoid "value too long for column type"
-- failures during admin quote creation (phones, zips, cities, vehicle fields).

ALTER TABLE "quotes" ALTER COLUMN "pickup_city" SET DATA TYPE VARCHAR(255);
ALTER TABLE "quotes" ALTER COLUMN "pickup_state" SET DATA TYPE VARCHAR(100);
ALTER TABLE "quotes" ALTER COLUMN "pickup_zip" SET DATA TYPE VARCHAR(50);
ALTER TABLE "quotes" ALTER COLUMN "pickup_contact_name" SET DATA TYPE VARCHAR(255);
ALTER TABLE "quotes" ALTER COLUMN "pickup_contact_phone" SET DATA TYPE VARCHAR(50);
ALTER TABLE "quotes" ALTER COLUMN "delivery_city" SET DATA TYPE VARCHAR(255);
ALTER TABLE "quotes" ALTER COLUMN "delivery_state" SET DATA TYPE VARCHAR(100);
ALTER TABLE "quotes" ALTER COLUMN "delivery_zip" SET DATA TYPE VARCHAR(50);
ALTER TABLE "quotes" ALTER COLUMN "delivery_contact_name" SET DATA TYPE VARCHAR(255);
ALTER TABLE "quotes" ALTER COLUMN "delivery_contact_phone" SET DATA TYPE VARCHAR(50);

ALTER TABLE "quote_vehicles" ALTER COLUMN "vin" SET DATA TYPE VARCHAR(32);
ALTER TABLE "quote_vehicles" ALTER COLUMN "make" SET DATA TYPE VARCHAR(100);
ALTER TABLE "quote_vehicles" ALTER COLUMN "model" SET DATA TYPE VARCHAR(100);
ALTER TABLE "quote_vehicles" ALTER COLUMN "type" SET DATA TYPE VARCHAR(100);
