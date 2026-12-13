-- CreateEnum
CREATE TYPE "catalog_revision_status" AS ENUM ('published', 'superseded');

-- DropIndex
DROP INDEX "stages_career_id_index_key";

-- AlterTable
ALTER TABLE "careers" ADD COLUMN     "current_revision_id" TEXT;

-- AlterTable
ALTER TABLE "stages" ADD COLUMN     "revision_id" TEXT;

-- AlterTable
ALTER TABLE "trail_enrollments" ADD COLUMN     "revision_id" TEXT;

-- CreateTable
CREATE TABLE "catalog_revisions" (
    "id" TEXT NOT NULL,
    "career_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "summary" TEXT NOT NULL,
    "day_to_day" TEXT[],
    "total_stages" INTEGER NOT NULL,
    "status" "catalog_revision_status" NOT NULL,
    "based_on_revision_id" TEXT,
    "source_mentor_trail_id" TEXT,
    "published_by" TEXT,
    "published_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "catalog_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_drafts" (
    "id" TEXT NOT NULL,
    "career_id" TEXT NOT NULL,
    "based_on_revision_id" TEXT,
    "source_mentor_trail_id" TEXT,
    "content" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "discarded_at" TIMESTAMPTZ(3),

    CONSTRAINT "catalog_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "catalog_revisions_career_id_number_key" ON "catalog_revisions"("career_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_drafts_source_mentor_trail_id_key" ON "catalog_drafts"("source_mentor_trail_id");

-- CreateIndex
CREATE INDEX "catalog_drafts_career_id_idx" ON "catalog_drafts"("career_id");

-- CreateIndex
CREATE UNIQUE INDEX "careers_current_revision_id_key" ON "careers"("current_revision_id");

-- CreateIndex
CREATE INDEX "stages_career_id_index_idx" ON "stages"("career_id", "index");

-- CreateIndex
CREATE UNIQUE INDEX "stages_revision_id_index_key" ON "stages"("revision_id", "index");

-- CreateIndex
CREATE INDEX "trail_enrollments_revision_id_idx" ON "trail_enrollments"("revision_id");

-- AddForeignKey
ALTER TABLE "careers" ADD CONSTRAINT "careers_current_revision_id_fkey" FOREIGN KEY ("current_revision_id") REFERENCES "catalog_revisions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_revisions" ADD CONSTRAINT "catalog_revisions_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_drafts" ADD CONSTRAINT "catalog_drafts_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stages" ADD CONSTRAINT "stages_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "catalog_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trail_enrollments" ADD CONSTRAINT "trail_enrollments_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "catalog_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Backfill
INSERT INTO "catalog_revisions" ("id", "career_id", "number", "summary", "day_to_day", "total_stages", "status", "published_at")
SELECT substr(md5('catalog-revision:' || "c"."id"), 1, 26), "c"."id", 1, "c"."summary", "c"."day_to_day", "c"."total_stages", 'published', now()
FROM "careers" "c"
WHERE EXISTS (SELECT 1 FROM "stages" "s" WHERE "s"."career_id" = "c"."id")
   OR EXISTS (SELECT 1 FROM "trail_enrollments" "e" WHERE "e"."career_id" = "c"."id");

UPDATE "stages" SET "revision_id" = substr(md5('catalog-revision:' || "career_id"), 1, 26);

UPDATE "trail_enrollments" SET "revision_id" = substr(md5('catalog-revision:' || "career_id"), 1, 26);

UPDATE "careers" SET "current_revision_id" = substr(md5('catalog-revision:' || "id"), 1, 26)
WHERE EXISTS (SELECT 1 FROM "catalog_revisions" "r" WHERE "r"."id" = substr(md5('catalog-revision:' || "careers"."id"), 1, 26));
