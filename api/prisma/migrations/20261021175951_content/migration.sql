-- CreateEnum
CREATE TYPE "material_kind" AS ENUM ('video', 'course', 'article');

-- CreateEnum
CREATE TYPE "price" AS ENUM ('free', 'paid');

-- CreateTable
CREATE TABLE "careers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL,
    "summary" TEXT NOT NULL,
    "day_to_day" TEXT[],
    "total_stages" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "careers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stages" (
    "id" TEXT NOT NULL,
    "career_id" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "xp" INTEGER NOT NULL,
    "minutes" INTEGER NOT NULL,
    "reading_minutes" INTEGER NOT NULL,
    "reading" TEXT[],
    "mentor_id" TEXT,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "correct_option_id" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_options" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materials" (
    "id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "material_kind" NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "price" "price" NOT NULL,
    "affiliate" BOOLEAN NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certifications" (
    "id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "price" "price" NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "certifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_recommendations" (
    "id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "mentor_id" TEXT NOT NULL,
    "material_title" TEXT NOT NULL,
    "quote" TEXT NOT NULL,

    CONSTRAINT "stage_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_questions" (
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,

    CONSTRAINT "discovery_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_options" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "weights" JSONB NOT NULL,

    CONSTRAINT "discovery_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "careers_position_key" ON "careers"("position");

-- CreateIndex
CREATE UNIQUE INDEX "stages_career_id_index_key" ON "stages"("career_id", "index");

-- CreateIndex
CREATE UNIQUE INDEX "tasks_stage_id_position_key" ON "tasks"("stage_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "questions_task_id_position_key" ON "questions"("task_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "question_options_question_id_position_key" ON "question_options"("question_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "stage_recommendations_stage_id_key" ON "stage_recommendations"("stage_id");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_questions_position_key" ON "discovery_questions"("position");

-- AddForeignKey
ALTER TABLE "stages" ADD CONSTRAINT "stages_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "materials" ADD CONSTRAINT "materials_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certifications" ADD CONSTRAINT "certifications_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_recommendations" ADD CONSTRAINT "stage_recommendations_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_recommendations" ADD CONSTRAINT "stage_recommendations_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_options" ADD CONSTRAINT "discovery_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "discovery_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
