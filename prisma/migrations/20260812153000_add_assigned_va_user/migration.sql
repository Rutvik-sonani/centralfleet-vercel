-- Add assigned VA (admin user) to quotes and orders
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "assigned_va_user_id" INTEGER;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "assigned_va_user_id" INTEGER;

CREATE INDEX IF NOT EXISTS "quotes_assigned_va_user_id_idx" ON "quotes"("assigned_va_user_id");
CREATE INDEX IF NOT EXISTS "orders_assigned_va_user_id_idx" ON "orders"("assigned_va_user_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'quotes_assigned_va_user_id_fkey'
  ) THEN
    ALTER TABLE "quotes"
      ADD CONSTRAINT "quotes_assigned_va_user_id_fkey"
      FOREIGN KEY ("assigned_va_user_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_assigned_va_user_id_fkey'
  ) THEN
    ALTER TABLE "orders"
      ADD CONSTRAINT "orders_assigned_va_user_id_fkey"
      FOREIGN KEY ("assigned_va_user_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
