-- CreateEnum
CREATE TYPE "sanction_kind" AS ENUM ('suspension', 'ban');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "admin_version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "account_sanctions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" "sanction_kind" NOT NULL,
    "reason" TEXT NOT NULL,
    "case_id" TEXT,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3),
    "created_by" TEXT NOT NULL,
    "lifted_at" TIMESTAMPTZ(3),
    "lifted_by" TEXT,

    CONSTRAINT "account_sanctions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "account_sanctions_user_id_starts_at_idx" ON "account_sanctions"("user_id", "starts_at");

-- AddForeignKey
ALTER TABLE "account_sanctions" ADD CONSTRAINT "account_sanctions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

