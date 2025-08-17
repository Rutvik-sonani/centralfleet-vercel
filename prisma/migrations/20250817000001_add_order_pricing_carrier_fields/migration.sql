-- Migration: Add missing pricing and carrier fields to Order table
-- Generated: 2025-08-17

-- Add customer pricing fields
ALTER TABLE "orders" ADD COLUMN "customer_price" DECIMAL(10,2);
ALTER TABLE "orders" ADD COLUMN "price_per_vehicle" DECIMAL(10,2);

-- Add carrier cost fields  
ALTER TABLE "orders" ADD COLUMN "carrier_cost" DECIMAL(10,2);
ALTER TABLE "orders" ADD COLUMN "carrier_cost_per_vehicle" DECIMAL(10,2);
ALTER TABLE "orders" ADD COLUMN "carrier_id" INTEGER;

-- Add profitability fields
ALTER TABLE "orders" ADD COLUMN "margin" DECIMAL(10,2);
ALTER TABLE "orders" ADD COLUMN "margin_percentage" DECIMAL(5,2);

-- Add dispatch-related fields
ALTER TABLE "orders" ADD COLUMN "assigned_carrier_quote_id" VARCHAR(30);
ALTER TABLE "orders" ADD COLUMN "carrier_selection_method" VARCHAR(20) DEFAULT 'system';

-- Add foreign key constraint for carrier (if carrier table exists)
-- ALTER TABLE "orders" ADD CONSTRAINT "orders_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id");

-- Add foreign key for assigned carrier quote
ALTER TABLE "orders" ADD CONSTRAINT "orders_carrier_quote_fkey" FOREIGN KEY ("assigned_carrier_quote_id") REFERENCES "carrier_quotes"("id");

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS "orders_carrier_id_idx" ON "orders"("carrier_id");
CREATE INDEX IF NOT EXISTS "orders_assigned_carrier_quote_idx" ON "orders"("assigned_carrier_quote_id");

-- Note: Data migration can be done separately after schema changes are applied
-- Existing orders will be updated by application logic during next quote acceptance