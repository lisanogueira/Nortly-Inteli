-- CreateTable
CREATE TABLE "simulado_attempts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "deadline_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3),
    "score" DOUBLE PRECISION,
    "state" JSONB NOT NULL,

    CONSTRAINT "simulado_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "simulado_attempts_user_id_started_at_idx" ON "simulado_attempts"("user_id", "started_at");

-- AddForeignKey
ALTER TABLE "simulado_attempts" ADD CONSTRAINT "simulado_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
