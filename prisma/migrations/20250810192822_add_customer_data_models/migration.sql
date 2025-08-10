-- CreateEnum
CREATE TYPE "CustomerType" AS ENUM ('dealership', 'individual', 'fleet');

-- CreateEnum
CREATE TYPE "CustomerStatus" AS ENUM ('active', 'inactive', 'suspended');

-- CreateEnum
CREATE TYPE "PortalStatus" AS ENUM ('active', 'inactive', 'suspended');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('quote', 'order', 'invoice', 'communication');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "account_manager" VARCHAR(255),
ADD COLUMN     "active_orders" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "active_quotes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "address" VARCHAR(500),
ADD COLUMN     "average_order_value" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "contact_person" VARCHAR(255),
ADD COLUMN     "credit_limit" DECIMAL(12,2),
ADD COLUMN     "credit_status" VARCHAR(50) NOT NULL DEFAULT 'Good',
ADD COLUMN     "current_balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "customer_type" "CustomerType",
ADD COLUMN     "last_login" TIMESTAMP(3),
ADD COLUMN     "last_order_date" TIMESTAMP(3),
ADD COLUMN     "overdue_invoices" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "payment_terms" VARCHAR(50),
ADD COLUMN     "payment_velocity" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "phone" VARCHAR(50),
ADD COLUMN     "portal_status" "PortalStatus" NOT NULL DEFAULT 'active',
ADD COLUMN     "portal_user_count" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "preferred_carriers" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "preferred_service" VARCHAR(100),
ADD COLUMN     "rating" DECIMAL(3,2),
ADD COLUMN     "status" "CustomerStatus" NOT NULL DEFAULT 'active',
ADD COLUMN     "total_orders" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "total_spent" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "customer_contacts" (
    "id" VARCHAR(30) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "role" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(50),
    "email" VARCHAR(255) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "has_portal_access" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_activities" (
    "id" VARCHAR(30) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "type" "ActivityType" NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "amount" DECIMAL(10,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_stats" (
    "id" VARCHAR(30) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "month" VARCHAR(20) NOT NULL,
    "year" INTEGER NOT NULL,
    "orders" INTEGER NOT NULL DEFAULT 0,
    "revenue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "satisfaction" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_contacts_user_id_idx" ON "customer_contacts"("user_id");

-- CreateIndex
CREATE INDEX "customer_contacts_email_idx" ON "customer_contacts"("email");

-- CreateIndex
CREATE INDEX "customer_activities_user_id_idx" ON "customer_activities"("user_id");

-- CreateIndex
CREATE INDEX "customer_activities_type_idx" ON "customer_activities"("type");

-- CreateIndex
CREATE INDEX "customer_activities_created_at_idx" ON "customer_activities"("created_at");

-- CreateIndex
CREATE INDEX "customer_stats_user_id_idx" ON "customer_stats"("user_id");

-- CreateIndex
CREATE INDEX "customer_stats_year_idx" ON "customer_stats"("year");

-- CreateIndex
CREATE UNIQUE INDEX "customer_stats_user_id_month_year_key" ON "customer_stats"("user_id", "month", "year");

-- AddForeignKey
ALTER TABLE "customer_contacts" ADD CONSTRAINT "customer_contacts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_activities" ADD CONSTRAINT "customer_activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_stats" ADD CONSTRAINT "customer_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
