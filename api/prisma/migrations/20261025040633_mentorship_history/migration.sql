-- CreateEnum
CREATE TYPE "mentorship_decision_kind" AS ENUM ('verified', 'refused', 'undo');

-- AlterTable
ALTER TABLE "mentorships" ADD COLUMN     "current_application_id" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "mentorship_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "job_title" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "linkedin_url" TEXT NOT NULL,
    "status" "mentorship_status" NOT NULL,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL,
    "decided_at" TIMESTAMPTZ(3),

    CONSTRAINT "mentorship_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentorship_decisions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "decision" "mentorship_decision_kind" NOT NULL,
    "reason" TEXT,
    "checklist" JSONB,
    "actor_id" TEXT NOT NULL,
    "resulting_version" INTEGER NOT NULL,
    "compensates_id" TEXT,
    "decided_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "mentorship_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mentorship_applications_user_id_submitted_at_idx" ON "mentorship_applications"("user_id", "submitted_at");

-- CreateIndex
CREATE UNIQUE INDEX "mentorship_decisions_compensates_id_key" ON "mentorship_decisions"("compensates_id");

-- CreateIndex
CREATE INDEX "mentorship_decisions_user_id_decided_at_idx" ON "mentorship_decisions"("user_id", "decided_at");

-- CreateIndex
CREATE INDEX "mentorship_decisions_application_id_idx" ON "mentorship_decisions"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "mentorships_current_application_id_key" ON "mentorships"("current_application_id");

-- AddForeignKey
ALTER TABLE "mentorships" ADD CONSTRAINT "mentorships_current_application_id_fkey" FOREIGN KEY ("current_application_id") REFERENCES "mentorship_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentorship_applications" ADD CONSTRAINT "mentorship_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentorship_decisions" ADD CONSTRAINT "mentorship_decisions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentorship_decisions" ADD CONSTRAINT "mentorship_decisions_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "mentorship_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentorship_decisions" ADD CONSTRAINT "mentorship_decisions_compensates_id_fkey" FOREIGN KEY ("compensates_id") REFERENCES "mentorship_decisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Backfill
INSERT INTO "mentorship_applications" ("id", "user_id", "job_title", "reason", "linkedin_url", "status", "submitted_at", "decided_at")
SELECT substr(md5('mentorship-application:' || "user_id"), 1, 26), "user_id", "job_title", "reason", "linkedin_url", "status", "submitted_at", "decided_at"
FROM "mentorships";

UPDATE "mentorships" SET "current_application_id" = substr(md5('mentorship-application:' || "user_id"), 1, 26);
