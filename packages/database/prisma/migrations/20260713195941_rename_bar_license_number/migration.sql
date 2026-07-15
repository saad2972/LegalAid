/*
  Warnings:

  - You are about to drop the column `bar_license_no` on the `volunteer_applications` table. All the data in the column will be lost.
  - Added the required column `bar_license_number` to the `volunteer_applications` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "volunteer_applications" DROP COLUMN "bar_license_no",
ADD COLUMN     "bar_license_number" TEXT NOT NULL;
