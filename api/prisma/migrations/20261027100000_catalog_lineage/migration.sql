ALTER TABLE "stages" ADD COLUMN "lineage_id" TEXT;
ALTER TABLE "tasks" ADD COLUMN "lineage_id" TEXT;

UPDATE "stages" SET "lineage_id" = "id" WHERE "lineage_id" IS NULL;
UPDATE "tasks" SET "lineage_id" = "id" WHERE "lineage_id" IS NULL;

ALTER TABLE "stages" ALTER COLUMN "lineage_id" SET NOT NULL;
ALTER TABLE "tasks" ALTER COLUMN "lineage_id" SET NOT NULL;

CREATE INDEX "stages_lineage_id_idx" ON "stages"("lineage_id");
CREATE INDEX "tasks_lineage_id_idx" ON "tasks"("lineage_id");
