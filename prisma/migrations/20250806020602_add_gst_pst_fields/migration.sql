-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "gst_amount" DECIMAL(10,2),
ADD COLUMN     "gst_rate" DECIMAL(5,2),
ADD COLUMN     "pst_amount" DECIMAL(10,2),
ADD COLUMN     "pst_rate" DECIMAL(5,2);
