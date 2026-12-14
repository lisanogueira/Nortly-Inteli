-- CreateTable
CREATE TABLE "project_lab_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "ratings" JSONB NOT NULL,
    "reflection" TEXT NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_lab_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_lab_sessions_user_id_created_at_idx" ON "project_lab_sessions"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "project_lab_sessions" ADD CONSTRAINT "project_lab_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
