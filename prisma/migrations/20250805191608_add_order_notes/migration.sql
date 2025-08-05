-- CreateEnum
CREATE TYPE "NoteType" AS ENUM ('note', 'status_change', 'dispatch', 'order_creation', 'customer_call', 'pickup_complete', 'delivery_complete', 'system_update');

-- CreateTable
CREATE TABLE "order_notes" (
    "id" VARCHAR(30) NOT NULL,
    "order_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "type" "NoteType" NOT NULL DEFAULT 'note',
    "author_id" INTEGER,
    "author_name" VARCHAR(255) NOT NULL,
    "activity_type" VARCHAR(50),
    "old_value" VARCHAR(255),
    "new_value" VARCHAR(255),
    "is_internal" BOOLEAN NOT NULL DEFAULT true,
    "priority" VARCHAR(20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_notes_order_id_idx" ON "order_notes"("order_id");

-- CreateIndex
CREATE INDEX "order_notes_type_idx" ON "order_notes"("type");

-- CreateIndex
CREATE INDEX "order_notes_created_at_idx" ON "order_notes"("created_at");

-- CreateIndex
CREATE INDEX "order_notes_author_id_idx" ON "order_notes"("author_id");

-- AddForeignKey
ALTER TABLE "order_notes" ADD CONSTRAINT "order_notes_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_notes" ADD CONSTRAINT "order_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
