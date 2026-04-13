-- Add Zoho purchase order ID storage on orders
ALTER TABLE "orders"
ADD COLUMN "zoho_purchase_order_id" VARCHAR(50);
