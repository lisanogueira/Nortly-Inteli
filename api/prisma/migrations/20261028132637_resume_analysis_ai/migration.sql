-- AlterTable
ALTER TABLE "resume_analyses" ADD COLUMN     "ats_checks" JSONB,
ADD COLUMN     "career_id" TEXT,
ADD COLUMN     "gaps" JSONB,
ADD COLUMN     "job_match" JSONB,
ADD COLUMN     "model_id" TEXT,
ADD COLUMN     "verdict" TEXT,
ADD COLUMN     "with_job_description" BOOLEAN;
