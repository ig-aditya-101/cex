/*
  Warnings:

  - You are about to drop the column `availavleBalance` on the `Balance` table. All the data in the column will be lost.
  - Added the required column `availableBalance` to the `Balance` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Balance" DROP COLUMN "availavleBalance",
ADD COLUMN     "availableBalance" DECIMAL(36,18) NOT NULL,
ALTER COLUMN "lockedBalance" SET DEFAULT 0;
