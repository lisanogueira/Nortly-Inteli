-- CreateTable
CREATE TABLE "sticker_unlocks" (
    "user_id" TEXT NOT NULL,
    "sticker_id" TEXT NOT NULL,
    "unlocked_at" TIMESTAMPTZ(3) NOT NULL,
    "seen_at" TIMESTAMPTZ(3),

    CONSTRAINT "sticker_unlocks_pkey" PRIMARY KEY ("user_id","sticker_id")
);

-- AddForeignKey
ALTER TABLE "sticker_unlocks" ADD CONSTRAINT "sticker_unlocks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
