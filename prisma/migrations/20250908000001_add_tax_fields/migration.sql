-- CreateEnum
CREATE TYPE "TaxType" AS ENUM ('GST', 'QST', 'HST', 'PST');

-- Add new tax columns to tax_rates table
ALTER TABLE "tax_rates" ADD COLUMN "hst_rate" DECIMAL(5,2);
ALTER TABLE "tax_rates" ADD COLUMN "pst_rate" DECIMAL(5,2);

-- Add new tax columns to invoices table
ALTER TABLE "invoices" ADD COLUMN "qst_amount" DECIMAL(10,2);
ALTER TABLE "invoices" ADD COLUMN "qst_rate" DECIMAL(5,2);
ALTER TABLE "invoices" ADD COLUMN "hst_amount" DECIMAL(10,2);
ALTER TABLE "invoices" ADD COLUMN "hst_rate" DECIMAL(5,2);

-- Update existing tax rates with proper HST/PST values
-- Ontario uses HST (13%) instead of separate GST/PST
UPDATE "tax_rates" SET 
  "hst_rate" = 13.0,
  "gst_rate" = 0.0,
  "qst_rate" = 0.0,
  "pst_rate" = 0.0
WHERE "state_code" = 'ON' AND "country" = 'CA';

-- Quebec uses GST (5%) + QST (9.975%)
UPDATE "tax_rates" SET 
  "gst_rate" = 5.0,
  "qst_rate" = 9.975,
  "hst_rate" = 0.0,
  "pst_rate" = 0.0
WHERE "state_code" = 'QC' AND "country" = 'CA';

-- British Columbia uses GST (5%) + PST (7%)
UPDATE "tax_rates" SET 
  "gst_rate" = 5.0,
  "qst_rate" = 0.0,
  "hst_rate" = 0.0,
  "pst_rate" = 7.0
WHERE "state_code" = 'BC' AND "country" = 'CA';

-- Add other Canadian provinces
INSERT INTO "tax_rates" ("state_code", "country", "gst_rate", "qst_rate", "hst_rate", "pst_rate", "zoho_tax_id", "created_at", "updated_at") VALUES
  ('AB', 'CA', 5.0, 0.0, 0.0, 0.0, '30379000000251340', NOW(), NOW()), -- Alberta - GST only
  ('SK', 'CA', 5.0, 0.0, 0.0, 6.0, '30379000000251340', NOW(), NOW()), -- Saskatchewan - GST + PST
  ('MB', 'CA', 5.0, 0.0, 0.0, 7.0, '30379000000251340', NOW(), NOW()), -- Manitoba - GST + PST
  ('NB', 'CA', 0.0, 0.0, 15.0, 0.0, '30379000000251340', NOW(), NOW()), -- New Brunswick - HST
  ('NS', 'CA', 0.0, 0.0, 15.0, 0.0, '30379000000251340', NOW(), NOW()), -- Nova Scotia - HST
  ('PE', 'CA', 0.0, 0.0, 15.0, 0.0, '30379000000251340', NOW(), NOW()), -- Prince Edward Island - HST
  ('NL', 'CA', 0.0, 0.0, 15.0, 0.0, '30379000000251340', NOW(), NOW()), -- Newfoundland and Labrador - HST
  ('YT', 'CA', 5.0, 0.0, 0.0, 0.0, '30379000000251340', NOW(), NOW()), -- Yukon - GST only
  ('NT', 'CA', 5.0, 0.0, 0.0, 0.0, '30379000000251340', NOW(), NOW()), -- Northwest Territories - GST only
  ('NU', 'CA', 5.0, 0.0, 0.0, 0.0, '30379000000251340', NOW(), NOW()) -- Nunavut - GST only
ON CONFLICT ("state_code", "country") DO NOTHING;