-- DEVIL STORE ownership and administration upgrade.
-- Additive except for replacing the legacy two-value Role enum with the three
-- owner roles plus CUSTOMER. Existing ADMIN accounts become CO_OWNER so their
-- credentials and access are preserved.

-- CreateEnum
CREATE TYPE "AdminScope" AS ENUM ('STORE', 'DEVILPAY', 'BOTH');

-- CreateEnum
CREATE TYPE "AdminInvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');

-- Replace the Role enum without losing existing accounts.
CREATE TYPE "Role_new" AS ENUM ('CUSTOMER', 'MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER');
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING (
  CASE WHEN "role"::text = 'ADMIN' THEN 'CO_OWNER' ELSE "role"::text END
)::"Role_new";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'CUSTOMER';
DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";

-- AlterTable
ALTER TABLE "User" ADD COLUMN "adminScope" "AdminScope";

-- CreateTable
CREATE TABLE "AdminPermission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "permission" TEXT NOT NULL,
    "allowed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminPermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminInvitation" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "scope" "AdminScope" NOT NULL,
    "permissions" JSONB,
    "message" VARCHAR(500),
    "tokenHash" TEXT NOT NULL,
    "status" "AdminInvitationStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "invitedById" TEXT,
    "acceptedUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminMfaChallenge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminMfaChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminPermission_userId_module_idx" ON "AdminPermission"("userId", "module");
CREATE UNIQUE INDEX "AdminPermission_userId_permission_key" ON "AdminPermission"("userId", "permission");
CREATE INDEX "AdminInvitation_email_status_idx" ON "AdminInvitation"("email", "status");
CREATE INDEX "AdminInvitation_status_expiresAt_idx" ON "AdminInvitation"("status", "expiresAt");
CREATE UNIQUE INDEX "AdminInvitation_tokenHash_key" ON "AdminInvitation"("tokenHash");
CREATE UNIQUE INDEX "AdminInvitation_acceptedUserId_key" ON "AdminInvitation"("acceptedUserId");
CREATE INDEX "AdminMfaChallenge_userId_expiresAt_idx" ON "AdminMfaChallenge"("userId", "expiresAt");
CREATE UNIQUE INDEX "AdminMfaChallenge_tokenHash_key" ON "AdminMfaChallenge"("tokenHash");

-- AddForeignKey
ALTER TABLE "AdminPermission" ADD CONSTRAINT "AdminPermission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminInvitation" ADD CONSTRAINT "AdminInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AdminInvitation" ADD CONSTRAINT "AdminInvitation_acceptedUserId_fkey" FOREIGN KEY ("acceptedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AdminMfaChallenge" ADD CONSTRAINT "AdminMfaChallenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve legacy administrators as Co-Owners with full store access and the
-- DEVIL PAY scope only when they previously had the dedicated payment flag.
UPDATE "User" SET "adminScope" = 'BOTH' WHERE "role" = 'CO_OWNER';

INSERT INTO "AdminPermission" ("id", "userId", "module", "permission", "allowed")
SELECT
  'legacy_store_' || u."id" || '_' || replace(p.permission, '.', '_'),
  u."id",
  'STORE',
  p.permission,
  true
FROM "User" u
CROSS JOIN (VALUES
  ('store.dashboard'),
  ('store.analytics'),
  ('store.products'),
  ('store.categories'),
  ('store.orders'),
  ('store.customers'),
  ('store.coupons'),
  ('store.rewards'),
  ('store.reviews'),
  ('store.support'),
  ('store.faqs'),
  ('store.settings'),
  ('store.audit')
) AS p(permission)
WHERE u."role" = 'CO_OWNER'
ON CONFLICT ("userId", "permission") DO NOTHING;

INSERT INTO "AdminPermission" ("id", "userId", "module", "permission", "allowed")
SELECT
  'legacy_pay_' || u."id" || '_' || replace(p.permission, '.', '_'),
  u."id",
  'DEVILPAY',
  p.permission,
  true
FROM "User" u
CROSS JOIN (VALUES
  ('devilpay.dashboard'),
  ('devilpay.transactions'),
  ('devilpay.analytics'),
  ('devilpay.manage'),
  ('devilpay.settings'),
  ('devilpay.monitoring'),
  ('devilpay.audit'),
  ('devilpay.admins')
) AS p(permission)
WHERE u."role" = 'CO_OWNER' AND u."devilPayAdmin" = true
ON CONFLICT ("userId", "permission") DO NOTHING;
