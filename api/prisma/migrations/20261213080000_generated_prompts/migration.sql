-- CreateTable
CREATE TABLE "generated_prompts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "focus" TEXT NOT NULL,
    "tips" JSONB NOT NULL,
    "model_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "generated_prompts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "generated_prompts_user_id_created_at_idx" ON "generated_prompts"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "generated_prompts" ADD CONSTRAINT "generated_prompts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
