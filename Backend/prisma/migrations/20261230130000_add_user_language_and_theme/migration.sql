-- CreateEnum
CREATE TYPE "language" AS ENUM ('en', 'bg');

-- CreateEnum
CREATE TYPE "theme" AS ENUM ('system', 'light', 'dark');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "language" "language" NOT NULL DEFAULT 'en',
ADD COLUMN     "theme" "theme" NOT NULL DEFAULT 'system';
