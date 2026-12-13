-- CreateEnum
CREATE TYPE "mentorship_status" AS ENUM ('pending', 'verified', 'refused');

-- CreateEnum
CREATE TYPE "mentor_trail_status" AS ENUM ('review', 'approved', 'adjust', 'refused');

-- CreateTable
CREATE TABLE "mentorships" (
    "user_id" TEXT NOT NULL,
    "status" "mentorship_status" NOT NULL,
    "job_title" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "linkedin_url" TEXT NOT NULL,
    "bio" TEXT NOT NULL DEFAULT '',
    "submitted_at" TIMESTAMPTZ(3) NOT NULL,
    "decided_at" TIMESTAMPTZ(3),

    CONSTRAINT "mentorships_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "mentor_trails" (
    "id" TEXT NOT NULL,
    "mentor_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "career_id" TEXT NOT NULL,
    "steps" TEXT[],
    "status" "mentor_trail_status" NOT NULL,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL,
    "decided_at" TIMESTAMPTZ(3),

    CONSTRAINT "mentor_trails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mentorships_status_idx" ON "mentorships"("status");

-- CreateIndex
CREATE INDEX "mentor_trails_mentor_id_submitted_at_idx" ON "mentor_trails"("mentor_id", "submitted_at");

-- AddForeignKey
ALTER TABLE "mentorships" ADD CONSTRAINT "mentorships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_trails" ADD CONSTRAINT "mentor_trails_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_trails" ADD CONSTRAINT "mentor_trails_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "careers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
