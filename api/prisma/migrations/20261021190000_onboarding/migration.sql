-- CreateTable
CREATE TABLE "onboarding_profiles" (
    "user_id" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "starting_point" TEXT NOT NULL,
    "knows_goal" BOOLEAN NOT NULL,
    "reminder_time" TEXT,
    "discovery_answers" JSONB NOT NULL,
    "completed_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "onboarding_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "career_waitlist" (
    "id" TEXT NOT NULL,
    "career_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "career_waitlist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "career_waitlist_career_id_user_id_key" ON "career_waitlist"("career_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- AddForeignKey
ALTER TABLE "onboarding_profiles" ADD CONSTRAINT "onboarding_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_waitlist" ADD CONSTRAINT "career_waitlist_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_waitlist" ADD CONSTRAINT "career_waitlist_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

