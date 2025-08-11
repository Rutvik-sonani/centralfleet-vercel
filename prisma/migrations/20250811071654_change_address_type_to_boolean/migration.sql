/*
  Warnings:

  - A unique constraint covering the columns `[user_id,email]` on the table `customer_contacts` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "addresses" ADD COLUMN     "is_personal" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "addresses_is_personal_idx" ON "addresses"("is_personal");

-- CreateIndex
CREATE UNIQUE INDEX "customer_contacts_user_id_email_key" ON "customer_contacts"("user_id", "email");
