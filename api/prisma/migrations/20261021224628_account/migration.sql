-- AlterTable
ALTER TABLE "users" ADD COLUMN     "password_changed_at" TIMESTAMPTZ(3);

update users set password_changed_at = created_at where password_hash is not null;
