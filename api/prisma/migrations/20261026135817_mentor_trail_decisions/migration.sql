-- CreateEnum
CREATE TYPE "mentor_trail_decision_kind" AS ENUM ('approved', 'adjust', 'refused', 'undo');

-- AlterTable
ALTER TABLE "mentor_trails" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "mentor_trail_decisions" (
    "id" TEXT NOT NULL,
    "trail_id" TEXT NOT NULL,
    "decision" "mentor_trail_decision_kind" NOT NULL,
    "message" TEXT,
    "actor_id" TEXT NOT NULL,
    "resulting_version" INTEGER NOT NULL,
    "compensates_id" TEXT,
    "decided_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "mentor_trail_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mentor_trail_decisions_compensates_id_key" ON "mentor_trail_decisions"("compensates_id");

-- CreateIndex
CREATE INDEX "mentor_trail_decisions_trail_id_decided_at_idx" ON "mentor_trail_decisions"("trail_id", "decided_at");

-- AddForeignKey
ALTER TABLE "mentor_trail_decisions" ADD CONSTRAINT "mentor_trail_decisions_trail_id_fkey" FOREIGN KEY ("trail_id") REFERENCES "mentor_trails"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_trail_decisions" ADD CONSTRAINT "mentor_trail_decisions_compensates_id_fkey" FOREIGN KEY ("compensates_id") REFERENCES "mentor_trail_decisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
