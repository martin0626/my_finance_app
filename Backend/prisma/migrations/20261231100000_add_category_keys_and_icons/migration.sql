-- CreateEnum
CREATE TYPE "category_key" AS ENUM ('groceries', 'eating_out', 'transport', 'home_and_bills', 'shopping', 'health', 'salary', 'gift', 'other_income');

-- CreateEnum
CREATE TYPE "category_icon" AS ENUM ('basket', 'cup', 'bus', 'house', 'bag', 'heart', 'briefcase', 'gift', 'coins', 'bolt', 'ticket', 'plane', 'tag');

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "default_key" "category_key",
ADD COLUMN     "icon" "category_icon" NOT NULL DEFAULT 'tag';

-- Existing users keep all their categories. Those with an untouched name of a
-- current default become that default: "Housing" is now "Home and bills". With
-- two of the same name, the oldest one does (ids sort by time).
WITH "defaults" ("old_name", "kind", "default_key", "name") AS (
    VALUES
        ('Groceries', 'expense', 'groceries', 'Groceries'),
        ('Eating out', 'expense', 'eating_out', 'Eating out'),
        ('Transport', 'expense', 'transport', 'Transport'),
        ('Housing', 'expense', 'home_and_bills', 'Home and bills'),
        ('Shopping', 'expense', 'shopping', 'Shopping'),
        ('Health', 'expense', 'health', 'Health'),
        ('Salary', 'income', 'salary', 'Salary'),
        ('Gifts', 'income', 'gift', 'Gift'),
        ('Other', 'income', 'other_income', 'Other income')
), "matches" AS (
    SELECT DISTINCT ON (c."user_id", d."default_key")
        c."id", d."default_key", d."name"
    FROM "categories" c
    JOIN "defaults" d ON d."old_name" = c."name" AND d."kind" = c."kind"::text
    WHERE c."parent_id" IS NULL
    ORDER BY c."user_id", d."default_key", c."id"
)
UPDATE "categories" c
SET "default_key" = m."default_key"::"category_key", "name" = m."name"
FROM "matches" m
WHERE m."id" = c."id";

UPDATE "categories"
SET "icon" = (CASE "default_key"
    WHEN 'groceries' THEN 'basket'
    WHEN 'eating_out' THEN 'cup'
    WHEN 'transport' THEN 'bus'
    WHEN 'home_and_bills' THEN 'house'
    WHEN 'shopping' THEN 'bag'
    WHEN 'health' THEN 'heart'
    WHEN 'salary' THEN 'briefcase'
    WHEN 'gift' THEN 'gift'
    WHEN 'other_income' THEN 'coins'
END)::"category_icon"
WHERE "default_key" IS NOT NULL;

-- The earlier defaults that are now ordinary categories.
UPDATE "categories"
SET "icon" = (CASE "name"
    WHEN 'Utilities' THEN 'bolt'
    WHEN 'Entertainment' THEN 'ticket'
    WHEN 'Travel' THEN 'plane'
    ELSE 'coins'
END)::"category_icon"
WHERE "default_key" IS NULL AND "parent_id" IS NULL
    AND (("kind" = 'expense' AND "name" IN ('Utilities', 'Entertainment', 'Travel'))
        OR ("kind" = 'income' AND "name" = 'Interest'));

-- DropIndex
DROP INDEX "categories_user_id_idx";

-- CreateIndex
CREATE UNIQUE INDEX "categories_user_id_default_key_key" ON "categories"("user_id", "default_key");
