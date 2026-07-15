/*
  Warnings:

  - Made the column `city` on table `volunteer_applications` required. This step will fail if there are existing NULL values in that column.

*/
-- Backfill existing rows with a NULL city before enforcing NOT NULL.
UPDATE "volunteer_applications" SET "city" = 'Karachi' WHERE "city" IS NULL;

-- AlterTable
ALTER TABLE "volunteer_applications" ALTER COLUMN "primary_domain" DROP NOT NULL,
ALTER COLUMN "city" SET NOT NULL;
