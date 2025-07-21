-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('primary', 'secondary', 'dispatch', 'accounting', 'operations', 'sales', 'driver', 'manager', 'owner', 'safety', 'maintenance', 'customer_service');

-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('active', 'inactive', 'suspended');

-- CreateEnum
CREATE TYPE "PreferredContact" AS ENUM ('email', 'phone', 'mobile', 'sms');

-- CreateTable
CREATE TABLE "carrier_contacts" (
    "id" VARCHAR(30) NOT NULL,
    "carrier_id" VARCHAR(20) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(50),
    "mobile" VARCHAR(50),
    "type" "ContactType" NOT NULL DEFAULT 'secondary',
    "status" "ContactStatus" NOT NULL DEFAULT 'active',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "preferred_contact" "PreferredContact" NOT NULL DEFAULT 'email',
    "time_zone" VARCHAR(50),
    "business_hours" VARCHAR(100),
    "department" VARCHAR(100),
    "notes" TEXT,
    "emergency_contact" BOOLEAN NOT NULL DEFAULT false,
    "last_contacted_at" TIMESTAMP(3),
    "last_response_at" TIMESTAMP(3),
    "total_contacts" INTEGER NOT NULL DEFAULT 0,
    "avg_response_time" DECIMAL(8,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carrier_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "carrier_contacts_carrier_id_idx" ON "carrier_contacts"("carrier_id");

-- CreateIndex
CREATE INDEX "carrier_contacts_type_idx" ON "carrier_contacts"("type");

-- CreateIndex
CREATE INDEX "carrier_contacts_status_idx" ON "carrier_contacts"("status");

-- CreateIndex
CREATE INDEX "carrier_contacts_is_primary_idx" ON "carrier_contacts"("is_primary");

-- CreateIndex
CREATE INDEX "carrier_contacts_email_idx" ON "carrier_contacts"("email");

-- CreateIndex
CREATE INDEX "carrier_contacts_created_at_idx" ON "carrier_contacts"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "unique_carrier_email" ON "carrier_contacts"("carrier_id", "email");

-- AddForeignKey
ALTER TABLE "carrier_contacts" ADD CONSTRAINT "carrier_contacts_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;