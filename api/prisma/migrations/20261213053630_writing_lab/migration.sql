-- CreateTable
CREATE TABLE "essays" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "prompt_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "essays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "essay_versions" (
    "id" TEXT NOT NULL,
    "essay_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "word_count" INTEGER NOT NULL,
    "review" JSONB,
    "model_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "reviewed_at" TIMESTAMPTZ(3),

    CONSTRAINT "essay_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "essays_user_id_updated_at_idx" ON "essays"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "essay_versions_reviewed_at_idx" ON "essay_versions"("reviewed_at");

-- CreateIndex
CREATE UNIQUE INDEX "essay_versions_essay_id_number_key" ON "essay_versions"("essay_id", "number");

-- AddForeignKey
ALTER TABLE "essays" ADD CONSTRAINT "essays_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "essay_versions" ADD CONSTRAINT "essay_versions_essay_id_fkey" FOREIGN KEY ("essay_id") REFERENCES "essays"("id") ON DELETE CASCADE ON UPDATE CASCADE;
