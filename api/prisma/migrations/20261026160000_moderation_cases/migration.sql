-- CreateEnum
CREATE TYPE "case_status" AS ENUM ('open', 'resolved');

-- CreateEnum
CREATE TYPE "case_target" AS ENUM ('post', 'reply', 'room', 'member', 'recommendation');

-- CreateEnum
CREATE TYPE "case_resolution" AS ENUM ('ignored', 'removed', 'suspended');

-- AlterTable
ALTER TABLE "replies" ADD COLUMN     "removed_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "stage_recommendations" ADD COLUMN     "hidden_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "study_rooms" ADD COLUMN     "removed_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "moderation_cases" (
    "id" TEXT NOT NULL,
    "target_type" "case_target" NOT NULL,
    "target_id" TEXT NOT NULL,
    "author_id" TEXT,
    "status" "case_status" NOT NULL,
    "resolution" "case_resolution",
    "report_count" INTEGER NOT NULL,
    "reasons" JSONB NOT NULL,
    "evidence" JSONB,
    "opened_at" TIMESTAMPTZ(3) NOT NULL,
    "due_at" TIMESTAMPTZ(3) NOT NULL,
    "resolved_at" TIMESTAMPTZ(3),
    "evidence_purged_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "moderation_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_case_decisions" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "resulting_version" INTEGER NOT NULL,
    "compensates_id" TEXT,
    "sanction_id" TEXT,
    "decided_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "moderation_case_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "moderation_cases_status_due_at_idx" ON "moderation_cases"("status", "due_at");

-- CreateIndex
CREATE INDEX "moderation_cases_author_id_idx" ON "moderation_cases"("author_id");

-- CreateIndex
CREATE INDEX "moderation_cases_target_type_target_id_idx" ON "moderation_cases"("target_type", "target_id");

-- CreateIndex
CREATE UNIQUE INDEX "moderation_case_decisions_compensates_id_key" ON "moderation_case_decisions"("compensates_id");

-- CreateIndex
CREATE INDEX "moderation_case_decisions_case_id_decided_at_idx" ON "moderation_case_decisions"("case_id", "decided_at");

-- AddForeignKey
ALTER TABLE "moderation_case_decisions" ADD CONSTRAINT "moderation_case_decisions_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "moderation_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- CreateIndex
CREATE UNIQUE INDEX "moderation_cases_open_target_key" ON "moderation_cases"("target_type", "target_id") WHERE "status" = 'open';
