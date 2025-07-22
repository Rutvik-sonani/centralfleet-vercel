-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "QuoteStatus" ADD VALUE 'sourcing_rates';
ALTER TYPE "QuoteStatus" ADD VALUE 'ready_for_review';
ALTER TYPE "QuoteStatus" ADD VALUE 'carrier_assigned';

-- AlterTable
ALTER TABLE "carrier_quotes" ADD COLUMN     "assigned_at" TIMESTAMP(3),
ADD COLUMN     "assigned_by_admin_id" INTEGER,
ADD COLUMN     "assigned_to_quote" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "assignment_notes" TEXT,
ADD COLUMN     "assignment_priority" INTEGER;

-- CreateIndex
CREATE INDEX "carrier_quotes_assigned_to_quote_assignment_priority_idx" ON "carrier_quotes"("assigned_to_quote", "assignment_priority");

-- CreateIndex
CREATE INDEX "carrier_quotes_assigned_at_idx" ON "carrier_quotes"("assigned_at");

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_assigned_by_admin_id_fkey" FOREIGN KEY ("assigned_by_admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
