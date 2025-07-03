-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "vehicle_id" INTEGER;

-- CreateIndex
CREATE INDEX "orders_vehicle_id_idx" ON "orders"("vehicle_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "quote_vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
