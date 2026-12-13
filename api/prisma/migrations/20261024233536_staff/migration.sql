-- CreateEnum
CREATE TYPE "staff_role" AS ENUM ('founder', 'reviewer');

-- CreateEnum
CREATE TYPE "staff_status" AS ENUM ('active', 'revoked');

-- CreateEnum
CREATE TYPE "staff_session_stage" AS ENUM ('mfa_pending', 'active');

-- CreateTable
CREATE TABLE "staff_members" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "staff_role" NOT NULL,
    "status" "staff_status" NOT NULL,
    "google_subject" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_mfa" (
    "member_id" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "pending_secret" TEXT,
    "enrolled_at" TIMESTAMPTZ(3),
    "last_used_step" INTEGER,

    CONSTRAINT "staff_mfa_pkey" PRIMARY KEY ("member_id")
);

-- CreateTable
CREATE TABLE "staff_recovery_codes" (
    "id" TEXT NOT NULL,
    "member_id" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "used_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_recovery_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_sessions" (
    "id" TEXT NOT NULL,
    "member_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "csrf_token_hash" TEXT NOT NULL,
    "stage" "staff_session_stage" NOT NULL,
    "mfa_failures" INTEGER NOT NULL DEFAULT 0,
    "mfa_verified_at" TIMESTAMPTZ(3),
    "last_activity_at" TIMESTAMPTZ(3) NOT NULL,
    "absolute_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_invites" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "staff_role" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "accepted_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "staff_members_email_key" ON "staff_members"("email");

-- CreateIndex
CREATE UNIQUE INDEX "staff_members_google_subject_key" ON "staff_members"("google_subject");

-- CreateIndex
CREATE UNIQUE INDEX "staff_recovery_codes_code_hash_key" ON "staff_recovery_codes"("code_hash");

-- CreateIndex
CREATE INDEX "staff_recovery_codes_member_id_idx" ON "staff_recovery_codes"("member_id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_sessions_token_hash_key" ON "staff_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "staff_sessions_member_id_idx" ON "staff_sessions"("member_id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_invites_token_hash_key" ON "staff_invites"("token_hash");

-- CreateIndex
CREATE INDEX "staff_invites_created_by_idx" ON "staff_invites"("created_by");

-- CreateIndex
CREATE INDEX "staff_invites_email_idx" ON "staff_invites"("email");

-- AddForeignKey
ALTER TABLE "staff_mfa" ADD CONSTRAINT "staff_mfa_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_recovery_codes" ADD CONSTRAINT "staff_recovery_codes_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_sessions" ADD CONSTRAINT "staff_sessions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invites" ADD CONSTRAINT "staff_invites_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Normalized emails
ALTER TABLE "staff_members" ADD CONSTRAINT "staff_members_email_normalized" CHECK ("email" = lower(btrim("email")));
ALTER TABLE "staff_invites" ADD CONSTRAINT "staff_invites_email_normalized" CHECK ("email" = lower(btrim("email")));
