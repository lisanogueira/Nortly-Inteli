-- Contraction: apply only after the milestone 2 API is live in production.

-- Backfill
UPDATE "stages" SET "revision_id" = "careers"."current_revision_id"
FROM "careers"
WHERE "stages"."career_id" = "careers"."id"
  AND "stages"."revision_id" IS NULL
  AND "careers"."current_revision_id" IS NOT NULL;

UPDATE "trail_enrollments" SET "revision_id" = "careers"."current_revision_id"
FROM "careers"
WHERE "trail_enrollments"."career_id" = "careers"."id"
  AND "trail_enrollments"."revision_id" IS NULL
  AND "careers"."current_revision_id" IS NOT NULL;

-- AlterTable
ALTER TABLE "stages" ALTER COLUMN "revision_id" SET NOT NULL;

-- AlterTable
ALTER TABLE "trail_enrollments" ALTER COLUMN "revision_id" SET NOT NULL;
