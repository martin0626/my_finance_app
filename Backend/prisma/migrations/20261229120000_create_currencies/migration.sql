-- CreateTable
CREATE TABLE "currencies" (
    "code" CHAR(3) NOT NULL,
    "name" TEXT NOT NULL,
    "minor_unit" SMALLINT NOT NULL,

    CONSTRAINT "currencies_pkey" PRIMARY KEY ("code")
);

-- Existing users already refer to EUR, and it is the column default. The other
-- currencies come from prisma/seed.sql.
INSERT INTO "currencies" ("code", "name", "minor_unit") VALUES ('EUR', 'Euro', 2);

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_base_currency_fkey" FOREIGN KEY ("base_currency") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

