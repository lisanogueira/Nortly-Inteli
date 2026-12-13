-- CreateEnum
CREATE TYPE "xp_event_kind" AS ENUM ('task', 'stage', 'bonus');

-- CreateEnum
CREATE TYPE "study_activity_kind" AS ENUM ('task', 'timer', 'room');

-- CreateTable
CREATE TABLE "xp_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" "xp_event_kind" NOT NULL,
    "source_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "xp" INTEGER NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "xp_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_activities" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" "study_activity_kind" NOT NULL,
    "day" DATE NOT NULL,
    "active_seconds" INTEGER,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "study_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "xp_events_occurred_at_idx" ON "xp_events"("occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "xp_events_user_id_kind_source_id_key" ON "xp_events"("user_id", "kind", "source_id");

-- CreateIndex
CREATE INDEX "study_activities_user_id_day_idx" ON "study_activities"("user_id", "day");

-- AddForeignKey
ALTER TABLE "xp_events" ADD CONSTRAINT "xp_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_activities" ADD CONSTRAINT "study_activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
