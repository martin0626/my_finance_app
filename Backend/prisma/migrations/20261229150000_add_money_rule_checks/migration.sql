-- The money rules that one row can break. Prisma can't express these.
-- The API refuses the same things first, with a readable error.

ALTER TABLE "currencies"
  ADD CONSTRAINT "currencies_code_check" CHECK ("code" ~ '^[A-Z]{3}$'),
  ADD CONSTRAINT "currencies_minor_unit_check" CHECK ("minor_unit" BETWEEN 0 AND 4);

ALTER TABLE "categories"
  ADD CONSTRAINT "categories_parent_check" CHECK ("parent_id" <> "id");

ALTER TABLE "transactions"
  -- Income is positive. An expense can be positive too: that is a refund.
  ADD CONSTRAINT "transactions_amount_sign_check"
    CHECK ("amount_minor" <> 0 AND ("kind" <> 'income' OR "amount_minor" > 0)),
  -- The API sends amounts as JSON numbers, which are exact up to 2^53 - 1.
  ADD CONSTRAINT "transactions_amount_range_check"
    CHECK (
      "amount_minor" BETWEEN -9007199254740991 AND 9007199254740991
      AND "original_amount_minor" BETWEEN -9007199254740991 AND 9007199254740991
    ),
  -- Income and expenses have a category. Transfers and adjustments don't.
  ADD CONSTRAINT "transactions_category_check"
    CHECK (("kind" IN ('income', 'expense')) = ("category_id" IS NOT NULL)),
  -- The original amount and currency come together, with the sign of the amount.
  ADD CONSTRAINT "transactions_original_check"
    CHECK (
      ("original_amount_minor" IS NULL) = ("original_currency" IS NULL)
      AND ("original_amount_minor" IS NULL OR "kind" IN ('income', 'expense'))
      AND sign("original_amount_minor") = sign("amount_minor")
    );
