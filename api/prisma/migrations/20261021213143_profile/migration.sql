-- AlterTable
ALTER TABLE "users" ADD COLUMN     "closed_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" TEXT NOT NULL,
    "show_avatar" BOOLEAN NOT NULL DEFAULT true,
    "show_career" BOOLEAN NOT NULL DEFAULT true,
    "show_job_title" BOOLEAN NOT NULL DEFAULT true,
    "show_level_streak" BOOLEAN NOT NULL DEFAULT true,
    "show_stickers" BOOLEAN NOT NULL DEFAULT true,
    "show_linkedin" BOOLEAN NOT NULL DEFAULT true,
    "show_github" BOOLEAN NOT NULL DEFAULT true,
    "show_ranking" BOOLEAN NOT NULL DEFAULT true,
    "situation" TEXT,
    "job_title" TEXT NOT NULL DEFAULT '',
    "linkedin" TEXT,
    "github" TEXT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
