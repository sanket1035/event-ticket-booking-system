-- AlterTable
ALTER TABLE "users" ADD COLUMN "wallet_balance" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN "refund_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "cancellation_fee" DECIMAL(10,2) NOT NULL DEFAULT 0;
