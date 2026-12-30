-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "transfer_id" UUID;

-- CreateTable
CREATE TABLE "transfers" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transfers_user_id_idx" ON "transfers"("user_id");

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A transaction is a side of a transfer exactly when its kind says so.
ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_transfer_check"
    CHECK (("kind" = 'transfer') = ("transfer_id" IS NOT NULL));

-- At most one side that sends and one that receives. Prisma can't express an
-- index on an expression. It also serves as the index of the foreign key.
CREATE UNIQUE INDEX "transactions_transfer_side_key"
  ON "transactions" ("transfer_id", ("amount_minor" > 0));
