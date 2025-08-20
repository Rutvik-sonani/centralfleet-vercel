-- CreateEnum
CREATE TYPE "EmailLogStatus" AS ENUM ('pending', 'sent', 'failed');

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
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_logs_pkey" PRIMARY KEY ("id")
);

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