/*
  Warnings:

  - The primary key for the `carrier_documents` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `carriers` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- CreateEnum
CREATE TYPE "OrganizationRole" AS ENUM ('owner', 'admin', 'member');

-- CreateEnum
CREATE TYPE "EmailLogStatus" AS ENUM ('pending', 'sent', 'failed');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DocumentType" ADD VALUE 'contract';
ALTER TYPE "DocumentType" ADD VALUE 'invoice';
ALTER TYPE "DocumentType" ADD VALUE 'bill_of_lading';
ALTER TYPE "DocumentType" ADD VALUE 'delivery_receipt';
ALTER TYPE "DocumentType" ADD VALUE 'photo';
ALTER TYPE "DocumentType" ADD VALUE 'damage_report';
ALTER TYPE "DocumentType" ADD VALUE 'inspection';

-- DropForeignKey
ALTER TABLE "carrier_contacts" DROP CONSTRAINT "carrier_contacts_carrier_id_fkey";

-- DropForeignKey
ALTER TABLE "carrier_documents" DROP CONSTRAINT "carrier_documents_carrier_id_fkey";

-- DropForeignKey
ALTER TABLE "carrier_quote_requests" DROP CONSTRAINT "carrier_quote_requests_carrier_id_fkey";

-- DropForeignKey
ALTER TABLE "carrier_quotes" DROP CONSTRAINT "carrier_quotes_carrier_id_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_carrier_quote_fkey";

-- AlterTable
ALTER TABLE "carrier_contacts" ALTER COLUMN "carrier_id" SET DATA TYPE VARCHAR(255);

-- AlterTable
ALTER TABLE "carrier_documents" DROP CONSTRAINT "carrier_documents_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "carrier_id" SET DATA TYPE VARCHAR(255),
ADD CONSTRAINT "carrier_documents_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "carrier_quote_requests" ALTER COLUMN "carrier_id" SET DATA TYPE VARCHAR(255);

-- AlterTable
ALTER TABLE "carrier_quotes" ALTER COLUMN "carrier_id" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "transit_days" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "carriers" DROP CONSTRAINT "carriers_pkey",
ADD COLUMN     "carrier_external_id" VARCHAR(20),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "dot_number" DROP NOT NULL,
ALTER COLUMN "mc_number" DROP NOT NULL,
ALTER COLUMN "city" DROP NOT NULL,
ALTER COLUMN "province" DROP NOT NULL,
ALTER COLUMN "postal_code" DROP NOT NULL,
ADD CONSTRAINT "carriers_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "from_city" VARCHAR(100),
ADD COLUMN     "from_company_name" VARCHAR(255),
ADD COLUMN     "from_country" VARCHAR(100),
ADD COLUMN     "from_email" VARCHAR(255),
ADD COLUMN     "from_phone" VARCHAR(50),
ADD COLUMN     "from_postal_code" VARCHAR(20),
ADD COLUMN     "from_province" VARCHAR(50),
ADD COLUMN     "from_street_address" VARCHAR(255),
ADD COLUMN     "from_tax_id" VARCHAR(100),
ADD COLUMN     "zoho_invoice_id" VARCHAR(50);

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "dispatch_instructions" TEXT,
ALTER COLUMN "carrier_id" SET DATA TYPE VARCHAR(255);

-- AlterTable
ALTER TABLE "quotes" ADD COLUMN     "delivery_instructions" TEXT,
ADD COLUMN     "pickup_instructions" TEXT,
ALTER COLUMN "pickup_city" DROP NOT NULL,
ALTER COLUMN "pickup_state" DROP NOT NULL,
ALTER COLUMN "pickup_zip" DROP NOT NULL,
ALTER COLUMN "delivery_city" DROP NOT NULL,
ALTER COLUMN "delivery_state" DROP NOT NULL,
ALTER COLUMN "delivery_zip" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_email_verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "notification_preferences" JSONB,
ADD COLUMN     "organization_name" VARCHAR(255),
ADD COLUMN     "organization_role" "OrganizationRole" NOT NULL DEFAULT 'owner',
ADD COLUMN     "parent_user_id" INTEGER,
ADD COLUMN     "zoho_billing_address_id" VARCHAR(50),
ADD COLUMN     "zoho_contact_id" VARCHAR(50),
ALTER COLUMN "password_hash" DROP NOT NULL;

-- CreateTable
CREATE TABLE "order_attachments" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "file_size" INTEGER,
    "file_type" VARCHAR(100),
    "uploaded_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_documents" (
    "id" VARCHAR(255) NOT NULL,
    "order_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" "DocumentType" NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiry_date" TIMESTAMP(3),
    "status" "DocumentStatus" NOT NULL DEFAULT 'pending',
    "verified_by" VARCHAR(255),
    "verified_at" TIMESTAMP(3),
    "file_size" INTEGER NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "uploaded_by" INTEGER NOT NULL,

    CONSTRAINT "order_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_documents" (
    "id" VARCHAR(255) NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" "DocumentType" NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiry_date" TIMESTAMP(3),
    "status" "DocumentStatus" NOT NULL DEFAULT 'pending',
    "verified_by" VARCHAR(255),
    "verified_at" TIMESTAMP(3),
    "file_size" INTEGER NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "uploaded_by" INTEGER NOT NULL,

    CONSTRAINT "quote_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_logs" (
    "id" VARCHAR(30) NOT NULL,
    "email_key" VARCHAR(255) NOT NULL,
    "recipient_email" VARCHAR(255) NOT NULL,
    "template_type" VARCHAR(100) NOT NULL,
    "related_entity_type" VARCHAR(50),
    "related_entity_id" VARCHAR(50),
    "status" "EmailLogStatus" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "message_id" VARCHAR(255),
    "error_message" TEXT,
    "email_data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_verification_tokens" (
    "id" VARCHAR(30) NOT NULL,
    "token" VARCHAR(255) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_rates" (
    "id" SERIAL NOT NULL,
    "state_code" VARCHAR(10) NOT NULL,
    "country" VARCHAR(10) NOT NULL,
    "gst_rate" DECIMAL(5,2) NOT NULL,
    "qst_rate" DECIMAL(5,2) NOT NULL,
    "zoho_tax_id" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_attachments_order_id_idx" ON "order_attachments"("order_id");

-- CreateIndex
CREATE INDEX "order_documents_order_id_idx" ON "order_documents"("order_id");

-- CreateIndex
CREATE INDEX "order_documents_status_idx" ON "order_documents"("status");

-- CreateIndex
CREATE INDEX "order_documents_type_idx" ON "order_documents"("type");

-- CreateIndex
CREATE INDEX "order_documents_uploaded_at_idx" ON "order_documents"("uploaded_at");

-- CreateIndex
CREATE INDEX "quote_documents_quote_id_idx" ON "quote_documents"("quote_id");

-- CreateIndex
CREATE INDEX "quote_documents_status_idx" ON "quote_documents"("status");

-- CreateIndex
CREATE INDEX "quote_documents_type_idx" ON "quote_documents"("type");

-- CreateIndex
CREATE INDEX "quote_documents_uploaded_at_idx" ON "quote_documents"("uploaded_at");

-- CreateIndex
CREATE UNIQUE INDEX "email_logs_email_key_key" ON "email_logs"("email_key");

-- CreateIndex
CREATE INDEX "email_logs_email_key_idx" ON "email_logs"("email_key");

-- CreateIndex
CREATE INDEX "email_logs_recipient_email_idx" ON "email_logs"("recipient_email");

-- CreateIndex
CREATE INDEX "email_logs_status_idx" ON "email_logs"("status");

-- CreateIndex
CREATE INDEX "email_logs_template_type_idx" ON "email_logs"("template_type");

-- CreateIndex
CREATE INDEX "email_logs_related_entity_type_related_entity_id_idx" ON "email_logs"("related_entity_type", "related_entity_id");

-- CreateIndex
CREATE INDEX "email_logs_created_at_idx" ON "email_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "email_verification_tokens_token_key" ON "email_verification_tokens"("token");

-- CreateIndex
CREATE INDEX "email_verification_tokens_token_idx" ON "email_verification_tokens"("token");

-- CreateIndex
CREATE INDEX "email_verification_tokens_email_idx" ON "email_verification_tokens"("email");

-- CreateIndex
CREATE INDEX "email_verification_tokens_user_id_idx" ON "email_verification_tokens"("user_id");

-- CreateIndex
CREATE INDEX "email_verification_tokens_expires_at_idx" ON "email_verification_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "tax_rates_state_code_idx" ON "tax_rates"("state_code");

-- CreateIndex
CREATE INDEX "tax_rates_country_idx" ON "tax_rates"("country");

-- CreateIndex
CREATE UNIQUE INDEX "tax_rates_state_code_country_key" ON "tax_rates"("state_code", "country");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_parent_user_id_fkey" FOREIGN KEY ("parent_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_assigned_carrier_quote_id_fkey" FOREIGN KEY ("assigned_carrier_quote_id") REFERENCES "carrier_quotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_contacts" ADD CONSTRAINT "carrier_contacts_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_documents" ADD CONSTRAINT "carrier_documents_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quote_requests" ADD CONSTRAINT "carrier_quote_requests_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_attachments" ADD CONSTRAINT "order_attachments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_attachments" ADD CONSTRAINT "order_attachments_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_documents" ADD CONSTRAINT "order_documents_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_documents" ADD CONSTRAINT "order_documents_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_documents" ADD CONSTRAINT "quote_documents_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_documents" ADD CONSTRAINT "quote_documents_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "orders_assigned_carrier_quote_idx" RENAME TO "orders_assigned_carrier_quote_id_idx";
