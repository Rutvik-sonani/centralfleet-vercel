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
ALTER TABLE "orders" ADD COLUMN "assigned_carrier_quote_id" INTEGER;
ALTER TABLE "orders" ADD COLUMN "carrier_selection_method" VARCHAR(20) DEFAULT 'system';

-- Add foreign key constraint for carrier (if carrier table exists)
-- ALTER TABLE "orders" ADD CONSTRAINT "orders_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id");

-- Add foreign key for assigned carrier quote
ALTER TABLE "orders" ADD CONSTRAINT "orders_carrier_quote_fkey" FOREIGN KEY ("assigned_carrier_quote_id") REFERENCES "carrier_quotes"("id");

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS "orders_carrier_id_idx" ON "orders"("carrier_id");
CREATE INDEX IF NOT EXISTS "orders_assigned_carrier_quote_idx" ON "orders"("assigned_carrier_quote_id");

-- Update existing orders with data from their quotes (where possible)
UPDATE "orders" 
SET 
    "customer_price" = q."totalPrice",
    "price_per_vehicle" = q."pricePerVehicle"
FROM "quotes" q 
WHERE "orders"."quote_id" = q."id" 
    AND "orders"."customer_price" IS NULL;

-- Calculate carrier costs from carrier quotes (cheapest assigned quote)
WITH carrier_costs AS (
    SELECT DISTINCT ON (o.id) 
        o.id as order_id,
        cq."carrierAmount" as carrier_cost,
        cq.id as carrier_quote_id
    FROM "orders" o
    JOIN "quotes" q ON o."quote_id" = q.id
    JOIN "carrier_quotes" cq ON cq."quoteId" = q.id
    WHERE cq."assignedToQuote" = true 
        AND cq."assignmentPriority" = 1
        AND o."carrier_cost" IS NULL
    ORDER BY o.id, cq."carrierAmount" ASC
)
UPDATE "orders"
SET 
    "carrier_cost" = cc.carrier_cost,
    "assigned_carrier_quote_id" = cc.carrier_quote_id,
    "margin" = ("customer_price" - cc.carrier_cost),
    "margin_percentage" = CASE 
        WHEN "customer_price" > 0 THEN 
            ROUND((("customer_price" - cc.carrier_cost) / "customer_price" * 100)::numeric, 2)
        ELSE 0 
    END
FROM carrier_costs cc
WHERE "orders".id = cc.order_id;