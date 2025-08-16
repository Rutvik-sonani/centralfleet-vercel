-- AlterTable
ALTER TABLE "addresses" ADD COLUMN     "contact_person" VARCHAR(255),
ADD COLUMN     "contact_phone" VARCHAR(50);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "billing_address" JSONB;
