-- Safe to run again: existing currencies are left as they are, because a
-- changed minor_unit would change the meaning of stored amounts.
INSERT INTO "currencies" ("code", "name", "minor_unit") VALUES
  ('EUR', 'Euro', 2),
  ('USD', 'US Dollar', 2),
  ('GBP', 'Pound Sterling', 2),
  ('CHF', 'Swiss Franc', 2),
  ('BGN', 'Bulgarian Lev', 2)
ON CONFLICT ("code") DO NOTHING;
