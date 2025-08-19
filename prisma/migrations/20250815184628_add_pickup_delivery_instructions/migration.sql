-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "dispatch_instructions" TEXT;

-- AlterTable
ALTER TABLE "quotes" ADD COLUMN     "delivery_instructions" TEXT,
ADD COLUMN     "pickup_instructions" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notification_preferences" JSONB;
