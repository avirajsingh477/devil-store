-- +goose Up
-- SQL to add PaymentGateway model and new columns on DevilPayPayment

-- Create the PaymentGateway model
CREATE TABLE "PaymentGateway" (
  "id" SERIAL NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "providerType" TEXT NOT NULL,
  "environment" TEXT NOT NULL DEFAULT 'TEST',
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "credentials_encrypted" TEXT,
  "credentials_masked" JSONB,
  "supported_methods" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "webhook_secret_encrypted" TEXT,
  "webhook_url" TEXT,
  "status" TEXT NOT NULL DEFAULT 'NOT_INTEGRATED',
  "last_test_at" TIMESTAMP(3),
  "last_test_result" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT now(),

  CONSTRAINT "PaymentGateway_pkey" PRIMARY KEY ("id")
);

-- Add gateway_id and payment_method columns to DevilPayPayment (nullable, backfill later)
ALTER TABLE "DevilPayPayment" ADD COLUMN "gateway_id" INTEGER;
ALTER TABLE "DevilPayPayment" ADD COLUMN "payment_method" TEXT;

-- Add index for faster lookups
CREATE INDEX "idx_devilpaypayment_gateway_id" ON "DevilPayPayment" ("gateway_id");
CREATE INDEX "idx_devilpaypayment_payment_method" ON "DevilPayPayment" ("payment_method");

-- +goose Down
DROP INDEX IF EXISTS "idx_devilpaypayment_payment_method";
DROP INDEX IF EXISTS "idx_devilpaypayment_gateway_id";
ALTER TABLE "DevilPayPayment" DROP COLUMN "payment_method";
ALTER TABLE "DevilPayPayment" DROP COLUMN "gateway_id";
DROP TABLE IF EXISTS "PaymentGateway";
