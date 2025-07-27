-- AlterTable
ALTER TABLE "quotes" ADD COLUMN     "carrier_cost" DECIMAL(10,2),
ADD COLUMN     "carrier_cost_per_vehicle" DECIMAL(10,2),
ADD COLUMN     "margin" DECIMAL(10,2),
ADD COLUMN     "margin_percentage" DECIMAL(5,2),
ADD COLUMN     "profit" DECIMAL(10,2),
ADD COLUMN     "selected_carrier_quote_id" VARCHAR(50);
