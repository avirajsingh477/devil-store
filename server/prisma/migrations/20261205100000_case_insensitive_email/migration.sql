-- Normalize all existing emails to lowercase
UPDATE "User" SET "email" = LOWER(TRIM("email")) WHERE "email" <> LOWER(TRIM("email"));

-- Create a unique index on lowercased email for case-insensitive uniqueness
-- This prevents duplicate accounts that differ only by email casing
-- and protects against registration race conditions
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_lower_unique" ON "User" (LOWER("email"));

-- Also normalize admin invitation emails
UPDATE "AdminInvitation" SET "email" = LOWER(TRIM("email")) WHERE "email" <> LOWER(TRIM("email"));

-- Normalize support ticket emails (for consistency, though not unique)
UPDATE "SupportTicket" SET "email" = LOWER(TRIM("email")) WHERE "email" <> LOWER(TRIM("email"));
