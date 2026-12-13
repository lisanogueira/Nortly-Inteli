ALTER TABLE "trail_enrollments" DROP CONSTRAINT "trail_enrollments_revision_id_fkey";

DROP INDEX "trail_enrollments_revision_id_idx";

ALTER TABLE "trail_enrollments" DROP COLUMN "revision_id";
