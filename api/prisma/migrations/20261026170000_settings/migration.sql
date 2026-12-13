-- CreateEnum
CREATE TYPE "feature_flag_key" AS ENUM ('resume_analysis', 'interview', 'room_creation');

-- CreateEnum
CREATE TYPE "notice_status" AS ENUM ('draft', 'published', 'retired');

-- AlterTable
ALTER TABLE "materials" ADD COLUMN     "partner_id" TEXT;

-- CreateTable
CREATE TABLE "feature_flags" (
    "key" "feature_flag_key" NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "feature_flags_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "partners" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "partners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_notices" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "status" "notice_status" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "published_at" TIMESTAMPTZ(3),
    "retired_at" TIMESTAMPTZ(3),

    CONSTRAINT "global_notices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "global_notices_status_created_at_idx" ON "global_notices"("status", "created_at");

-- CreateIndex
CREATE INDEX "materials_partner_id_idx" ON "materials"("partner_id");

-- AddForeignKey
ALTER TABLE "materials" ADD CONSTRAINT "materials_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- CreateIndex
CREATE UNIQUE INDEX "global_notices_single_published_key" ON "global_notices"((1)) WHERE "status" = 'published';

-- Seed
INSERT INTO "feature_flags" ("key", "enabled", "version", "updated_at") VALUES
    ('resume_analysis', true, 1, now()),
    ('interview', true, 1, now()),
    ('room_creation', true, 1, now());
