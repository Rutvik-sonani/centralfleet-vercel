-- CreateEnum
CREATE TYPE "Role" AS ENUM ('customer', 'admin');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('requested', 'sent', 'accepted', 'rejected');

-- CreateEnum
CREATE TYPE "VehicleCondition" AS ENUM ('running', 'non-running');

-- CreateEnum
CREATE TYPE "TransportType" AS ENUM ('open', 'enclosed');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'confirmed', 'in_transit', 'delivered', 'cancelled');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('unpaid', 'paid', 'overdue', 'processing', 'cancelled');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('order_update', 'payment', 'quote', 'delivery', 'system', 'reminder');

-- CreateEnum
CREATE TYPE "CarrierRequestStatus" AS ENUM ('draft', 'sent', 'delivered', 'read', 'responded', 'declined', 'expired', 'cancelled');

-- CreateEnum
CREATE TYPE "RequestPriority" AS ENUM ('low', 'normal', 'high', 'urgent');

-- CreateEnum
CREATE TYPE "EmailStatus" AS ENUM ('pending', 'sent', 'delivered', 'opened', 'bounced', 'failed');

-- CreateEnum
CREATE TYPE "FollowUpType" AS ENUM ('reminder', 'urgent', 'clarification', 'deadline', 'final_notice');

-- CreateEnum
CREATE TYPE "ContactMethod" AS ENUM ('email', 'phone', 'sms');

-- CreateEnum
CREATE TYPE "CarrierQuoteStatus" AS ENUM ('received', 'under_review', 'approved', 'rejected', 'selected', 'expired');

-- CreateEnum
CREATE TYPE "CarrierStatus" AS ENUM ('active', 'inactive', 'pending', 'suspended');

-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('primary', 'secondary', 'dispatch', 'accounting', 'operations', 'sales', 'driver', 'manager', 'owner', 'safety', 'maintenance', 'customer_service');

-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('active', 'inactive', 'suspended');

-- CreateEnum
CREATE TYPE "PreferredContact" AS ENUM ('email', 'phone', 'mobile', 'sms');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('insurance', 'registration', 'license', 'certificate', 'other');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('valid', 'expired', 'pending');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "company" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'customer',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" SERIAL NOT NULL,
    "quote_id" VARCHAR(20) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "status" "QuoteStatus" NOT NULL DEFAULT 'requested',
    "pickup_address" TEXT NOT NULL,
    "pickup_city" VARCHAR(100) NOT NULL,
    "pickup_state" VARCHAR(50) NOT NULL,
    "pickup_zip" VARCHAR(20) NOT NULL,
    "pickup_date" DATE,
    "pickup_contact_name" VARCHAR(100),
    "pickup_contact_phone" VARCHAR(20),
    "pickup_contact_email" VARCHAR(255),
    "delivery_address" TEXT NOT NULL,
    "delivery_city" VARCHAR(100) NOT NULL,
    "delivery_state" VARCHAR(50) NOT NULL,
    "delivery_zip" VARCHAR(20) NOT NULL,
    "delivery_date" DATE,
    "delivery_contact_name" VARCHAR(100),
    "delivery_contact_phone" VARCHAR(20),
    "delivery_contact_email" VARCHAR(255),
    "price_per_vehicle" DECIMAL(10,2),
    "total_price" DECIMAL(10,2),
    "valid_until" DATE,
    "special_instructions" TEXT,
    "internal_notes" TEXT,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMP(3),
    "responded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_vehicles" (
    "id" SERIAL NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "vin" VARCHAR(17),
    "year" INTEGER NOT NULL,
    "make" VARCHAR(50) NOT NULL,
    "model" VARCHAR(50) NOT NULL,
    "condition" "VehicleCondition" NOT NULL DEFAULT 'running',
    "transport_type" "TransportType" NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_attachments" (
    "id" SERIAL NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "file_size" INTEGER,
    "file_type" VARCHAR(100),
    "uploaded_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" SERIAL NOT NULL,
    "order_id" VARCHAR(20) NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "vehicle_id" INTEGER,
    "status" "OrderStatus" NOT NULL DEFAULT 'pending',
    "carrier_name" VARCHAR(255),
    "carrier_contact" VARCHAR(100),
    "carrier_phone" VARCHAR(20),
    "carrier_email" VARCHAR(255),
    "tracking_number" VARCHAR(100),
    "estimated_pickup_date" DATE,
    "actual_pickup_date" DATE,
    "estimated_delivery_date" DATE,
    "actual_delivery_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" SERIAL NOT NULL,
    "invoice_id" VARCHAR(20) NOT NULL,
    "order_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'unpaid',
    "issue_date" DATE NOT NULL,
    "due_date" DATE NOT NULL,
    "paid_date" DATE,
    "subtotal" DECIMAL(10,2) NOT NULL,
    "tax_rate" DECIMAL(5,2) NOT NULL,
    "tax_amount" DECIMAL(10,2) NOT NULL,
    "total_amount" DECIMAL(10,2) NOT NULL,
    "payment_method" VARCHAR(50),
    "payment_reference" VARCHAR(255),
    "terms" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_line_items" (
    "id" SERIAL NOT NULL,
    "invoice_id" INTEGER NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "details" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" DECIMAL(10,2) NOT NULL,
    "total_price" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "notification_id" VARCHAR(20) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "is_important" BOOLEAN NOT NULL DEFAULT false,
    "related_order_id" VARCHAR(20),
    "related_invoice_id" VARCHAR(20),
    "action_url" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carriers" (
    "id" VARCHAR(20) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "dot_number" VARCHAR(20) NOT NULL,
    "mc_number" VARCHAR(20) NOT NULL,
    "business_type" VARCHAR(100),
    "year_established" INTEGER,
    "website" VARCHAR(500),
    "contact_name" VARCHAR(255) NOT NULL,
    "contact_title" VARCHAR(100),
    "contact_email" VARCHAR(255) NOT NULL,
    "contact_phone" VARCHAR(50) NOT NULL,
    "contact_mobile" VARCHAR(50),
    "street_address" VARCHAR(500) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "province" VARCHAR(100) NOT NULL,
    "postal_code" VARCHAR(20) NOT NULL,
    "country" VARCHAR(100) NOT NULL DEFAULT 'Canada',
    "equipment_types" TEXT[],
    "coverage_areas" TEXT[],
    "specialties" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "certifications" TEXT[] DEFAULT ARRAY['DOT Compliant']::TEXT[],
    "capacity" INTEGER NOT NULL DEFAULT 0,
    "insurance_company" VARCHAR(255),
    "liability_coverage" VARCHAR(100),
    "cargo_coverage" VARCHAR(100),
    "auto_coverage" VARCHAR(100),
    "insurance_expiry" DATE NOT NULL,
    "payment_terms" VARCHAR(50) NOT NULL,
    "credit_score" VARCHAR(10),
    "rate_per_mile" DECIMAL(8,2),
    "rating" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "performance_score" INTEGER NOT NULL DEFAULT 0,
    "total_loads" INTEGER NOT NULL DEFAULT 0,
    "active_loads" INTEGER NOT NULL DEFAULT 0,
    "available_capacity" INTEGER NOT NULL DEFAULT 0,
    "on_time_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "damage_claim_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "avg_response_time" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "status" "CarrierStatus" NOT NULL DEFAULT 'pending',
    "preferred" BOOLEAN NOT NULL DEFAULT false,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "joined_date" DATE NOT NULL,
    "last_load_date" DATE,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carriers_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "carrier_documents" (
    "id" VARCHAR(36) NOT NULL,
    "carrier_id" VARCHAR(20) NOT NULL,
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

    CONSTRAINT "carrier_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_quote_requests" (
    "id" VARCHAR(30) NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "carrier_id" VARCHAR(20) NOT NULL,
    "request_id" VARCHAR(30) NOT NULL,
    "status" "CarrierRequestStatus" NOT NULL DEFAULT 'sent',
    "priority" "RequestPriority" NOT NULL DEFAULT 'normal',
    "requested_amount" DECIMAL(10,2),
    "max_acceptable_amount" DECIMAL(10,2),
    "request_deadline" TIMESTAMP(3),
    "estimated_response" TIMESTAMP(3),
    "pickup_flexibility" INTEGER,
    "delivery_flexibility" INTEGER,
    "request_message" TEXT,
    "internal_notes" TEXT,
    "contact_person_id" VARCHAR(30),
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "response_received_at" TIMESTAMP(3),
    "follow_up_count" INTEGER NOT NULL DEFAULT 0,
    "last_follow_up_at" TIMESTAMP(3),
    "sent_by_admin_id" INTEGER NOT NULL,
    "last_action_by_admin_id" INTEGER,
    "email_thread_id" VARCHAR(100),
    "email_status" "EmailStatus",
    "email_sent_at" TIMESTAMP(3),
    "email_delivered" BOOLEAN NOT NULL DEFAULT false,
    "email_opened" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carrier_quote_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_request_follow_ups" (
    "id" VARCHAR(30) NOT NULL,
    "carrier_request_id" VARCHAR(30) NOT NULL,
    "type" "FollowUpType" NOT NULL,
    "method" "ContactMethod" NOT NULL,
    "subject" VARCHAR(255),
    "message" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "response_received" BOOLEAN NOT NULL DEFAULT false,
    "response_received_at" TIMESTAMP(3),
    "sent_by_admin_id" INTEGER NOT NULL,
    "email_message_id" VARCHAR(100),
    "email_delivered" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carrier_request_follow_ups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_quotes" (
    "id" VARCHAR(30) NOT NULL,
    "carrier_request_id" VARCHAR(30) NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "carrier_id" VARCHAR(20) NOT NULL,
    "carrier_quote_id" VARCHAR(50) NOT NULL,
    "status" "CarrierQuoteStatus" NOT NULL DEFAULT 'received',
    "carrier_amount" DECIMAL(10,2) NOT NULL,
    "customer_amount" DECIMAL(10,2) NOT NULL,
    "margin" DECIMAL(10,2) NOT NULL,
    "margin_percentage" DECIMAL(5,2) NOT NULL,
    "estimated_pickup_date" TIMESTAMP(3),
    "estimated_delivery_date" TIMESTAMP(3),
    "transit_days" INTEGER,
    "transport_type" "TransportType",
    "payment_terms" VARCHAR(100),
    "valid_until" TIMESTAMP(3),
    "cancellation_terms" TEXT,
    "special_requirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "insurance_coverage" DECIMAL(10,2),
    "deductible" DECIMAL(8,2),
    "expedited_service" BOOLEAN NOT NULL DEFAULT false,
    "tracking_included" BOOLEAN NOT NULL DEFAULT true,
    "storage_available" BOOLEAN NOT NULL DEFAULT false,
    "response_message" TEXT,
    "attachment_urls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "contact_person_id" VARCHAR(30),
    "reviewed_by_admin_id" INTEGER,
    "reviewed_at" TIMESTAMP(3),
    "admin_notes" TEXT,
    "selected_for_customer" BOOLEAN NOT NULL DEFAULT false,
    "selected_at" TIMESTAMP(3),
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carrier_quotes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_quote_id_key" ON "quotes"("quote_id");

-- CreateIndex
CREATE INDEX "quotes_user_id_idx" ON "quotes"("user_id");

-- CreateIndex
CREATE INDEX "quotes_status_idx" ON "quotes"("status");

-- CreateIndex
CREATE INDEX "quotes_quote_id_idx" ON "quotes"("quote_id");

-- CreateIndex
CREATE INDEX "quote_vehicles_quote_id_idx" ON "quote_vehicles"("quote_id");

-- CreateIndex
CREATE INDEX "quote_attachments_quote_id_idx" ON "quote_attachments"("quote_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_id_key" ON "orders"("order_id");

-- CreateIndex
CREATE INDEX "orders_quote_id_idx" ON "orders"("quote_id");

-- CreateIndex
CREATE INDEX "orders_user_id_idx" ON "orders"("user_id");

-- CreateIndex
CREATE INDEX "orders_vehicle_id_idx" ON "orders"("vehicle_id");

-- CreateIndex
CREATE INDEX "orders_status_idx" ON "orders"("status");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_invoice_id_key" ON "invoices"("invoice_id");

-- CreateIndex
CREATE INDEX "invoices_order_id_idx" ON "invoices"("order_id");

-- CreateIndex
CREATE INDEX "invoices_user_id_idx" ON "invoices"("user_id");

-- CreateIndex
CREATE INDEX "invoices_status_idx" ON "invoices"("status");

-- CreateIndex
CREATE INDEX "invoices_issue_date_idx" ON "invoices"("issue_date");

-- CreateIndex
CREATE INDEX "invoices_due_date_idx" ON "invoices"("due_date");

-- CreateIndex
CREATE INDEX "invoice_line_items_invoice_id_idx" ON "invoice_line_items"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_notification_id_key" ON "notifications"("notification_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_type_idx" ON "notifications"("type");

-- CreateIndex
CREATE INDEX "notifications_is_read_idx" ON "notifications"("is_read");

-- CreateIndex
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "carriers_dot_number_key" ON "carriers"("dot_number");

-- CreateIndex
CREATE UNIQUE INDEX "carriers_mc_number_key" ON "carriers"("mc_number");

-- CreateIndex
CREATE INDEX "carriers_dot_number_idx" ON "carriers"("dot_number");

-- CreateIndex
CREATE INDEX "carriers_mc_number_idx" ON "carriers"("mc_number");

-- CreateIndex
CREATE INDEX "carriers_status_idx" ON "carriers"("status");

-- CreateIndex
CREATE INDEX "carriers_preferred_idx" ON "carriers"("preferred");

-- CreateIndex
CREATE INDEX "carriers_verified_idx" ON "carriers"("verified");

-- CreateIndex
CREATE INDEX "carriers_province_idx" ON "carriers"("province");

-- CreateIndex
CREATE INDEX "carriers_created_at_idx" ON "carriers"("created_at");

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
CREATE UNIQUE INDEX "carrier_contacts_carrier_id_email_key" ON "carrier_contacts"("carrier_id", "email");

-- CreateIndex
CREATE INDEX "carrier_documents_carrier_id_idx" ON "carrier_documents"("carrier_id");

-- CreateIndex
CREATE INDEX "carrier_documents_type_idx" ON "carrier_documents"("type");

-- CreateIndex
CREATE INDEX "carrier_documents_status_idx" ON "carrier_documents"("status");

-- CreateIndex
CREATE INDEX "carrier_documents_uploaded_at_idx" ON "carrier_documents"("uploaded_at");

-- CreateIndex
CREATE UNIQUE INDEX "carrier_quote_requests_request_id_key" ON "carrier_quote_requests"("request_id");

-- CreateIndex
CREATE INDEX "carrier_quote_requests_quote_id_idx" ON "carrier_quote_requests"("quote_id");

-- CreateIndex
CREATE INDEX "carrier_quote_requests_carrier_id_idx" ON "carrier_quote_requests"("carrier_id");

-- CreateIndex
CREATE INDEX "carrier_quote_requests_status_idx" ON "carrier_quote_requests"("status");

-- CreateIndex
CREATE INDEX "carrier_quote_requests_sent_at_idx" ON "carrier_quote_requests"("sent_at");

-- CreateIndex
CREATE INDEX "carrier_quote_requests_request_deadline_idx" ON "carrier_quote_requests"("request_deadline");

-- CreateIndex
CREATE UNIQUE INDEX "carrier_quote_requests_quote_id_carrier_id_key" ON "carrier_quote_requests"("quote_id", "carrier_id");

-- CreateIndex
CREATE INDEX "carrier_request_follow_ups_carrier_request_id_idx" ON "carrier_request_follow_ups"("carrier_request_id");

-- CreateIndex
CREATE INDEX "carrier_request_follow_ups_sent_at_idx" ON "carrier_request_follow_ups"("sent_at");

-- CreateIndex
CREATE INDEX "carrier_quotes_carrier_request_id_idx" ON "carrier_quotes"("carrier_request_id");

-- CreateIndex
CREATE INDEX "carrier_quotes_quote_id_idx" ON "carrier_quotes"("quote_id");

-- CreateIndex
CREATE INDEX "carrier_quotes_carrier_id_idx" ON "carrier_quotes"("carrier_id");

-- CreateIndex
CREATE INDEX "carrier_quotes_status_idx" ON "carrier_quotes"("status");

-- CreateIndex
CREATE INDEX "carrier_quotes_received_at_idx" ON "carrier_quotes"("received_at");

-- CreateIndex
CREATE INDEX "carrier_quotes_selected_for_customer_idx" ON "carrier_quotes"("selected_for_customer");

-- CreateIndex
CREATE UNIQUE INDEX "carrier_quotes_carrier_request_id_carrier_quote_id_key" ON "carrier_quotes"("carrier_request_id", "carrier_quote_id");

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_vehicles" ADD CONSTRAINT "quote_vehicles_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_attachments" ADD CONSTRAINT "quote_attachments_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_attachments" ADD CONSTRAINT "quote_attachments_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "quote_vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_line_items" ADD CONSTRAINT "invoice_line_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_contacts" ADD CONSTRAINT "carrier_contacts_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_documents" ADD CONSTRAINT "carrier_documents_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quote_requests" ADD CONSTRAINT "carrier_quote_requests_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quote_requests" ADD CONSTRAINT "carrier_quote_requests_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quote_requests" ADD CONSTRAINT "carrier_quote_requests_contact_person_id_fkey" FOREIGN KEY ("contact_person_id") REFERENCES "carrier_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quote_requests" ADD CONSTRAINT "carrier_quote_requests_sent_by_admin_id_fkey" FOREIGN KEY ("sent_by_admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quote_requests" ADD CONSTRAINT "carrier_quote_requests_last_action_by_admin_id_fkey" FOREIGN KEY ("last_action_by_admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_request_follow_ups" ADD CONSTRAINT "carrier_request_follow_ups_carrier_request_id_fkey" FOREIGN KEY ("carrier_request_id") REFERENCES "carrier_quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_request_follow_ups" ADD CONSTRAINT "carrier_request_follow_ups_sent_by_admin_id_fkey" FOREIGN KEY ("sent_by_admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_carrier_request_id_fkey" FOREIGN KEY ("carrier_request_id") REFERENCES "carrier_quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_contact_person_id_fkey" FOREIGN KEY ("contact_person_id") REFERENCES "carrier_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_quotes" ADD CONSTRAINT "carrier_quotes_reviewed_by_admin_id_fkey" FOREIGN KEY ("reviewed_by_admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
