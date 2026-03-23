-- AlterTable
ALTER TABLE "quotes"
ADD COLUMN "deleted_at" TIMESTAMP(3),
ADD COLUMN "deleted_by_id" INTEGER;

-- AlterTable
ALTER TABLE "orders"
ADD COLUMN "deleted_at" TIMESTAMP(3),
ADD COLUMN "deleted_by_id" INTEGER;

-- AlterTable
ALTER TABLE "invoices"
ADD COLUMN "deleted_at" TIMESTAMP(3),
ADD COLUMN "deleted_by_id" INTEGER;

-- CreateIndex
CREATE INDEX "quotes_deleted_at_idx" ON "quotes"("deleted_at");
CREATE INDEX "quotes_status_deleted_at_idx" ON "quotes"("status", "deleted_at");
CREATE INDEX "quotes_created_at_deleted_at_idx" ON "quotes"("created_at", "deleted_at");

-- CreateIndex
CREATE INDEX "orders_deleted_at_idx" ON "orders"("deleted_at");
CREATE INDEX "orders_status_deleted_at_idx" ON "orders"("status", "deleted_at");
CREATE INDEX "orders_created_at_deleted_at_idx" ON "orders"("created_at", "deleted_at");

-- CreateIndex
CREATE INDEX "invoices_deleted_at_idx" ON "invoices"("deleted_at");
CREATE INDEX "invoices_status_deleted_at_idx" ON "invoices"("status", "deleted_at");
CREATE INDEX "invoices_created_at_deleted_at_idx" ON "invoices"("created_at", "deleted_at");
