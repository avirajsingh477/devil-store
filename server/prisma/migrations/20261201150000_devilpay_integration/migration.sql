-- CreateEnum
CREATE TYPE "DevilPayStatus" AS ENUM ('CREATED', 'PENDING', 'AWAITING_PAYMENT', 'PROCESSING', 'CONFIRMING', 'CONFIRMED', 'EXPIRED', 'UNDERPAID', 'OVERPAID', 'FAILED', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "DevilPayEnvironment" AS ENUM ('TEST', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "DevilPayConfirmationTarget" AS ENUM ('CONFIRMED', 'FINISHED');

-- CreateEnum
CREATE TYPE "DevilPayWebhookStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'DUPLICATE', 'IGNORED', 'REJECTED', 'FAILED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "devilPayAdmin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "DevilPayPayment" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'nowpayments',
    "providerPaymentId" TEXT,
    "providerPurchaseId" TEXT,
    "cryptocurrency" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "payCurrency" TEXT NOT NULL,
    "priceAmountCents" INTEGER NOT NULL,
    "priceCurrency" TEXT NOT NULL DEFAULT 'USD',
    "requestedAmount" TEXT,
    "receivedAmount" TEXT,
    "status" "DevilPayStatus" NOT NULL DEFAULT 'CREATED',
    "environment" "DevilPayEnvironment" NOT NULL DEFAULT 'TEST',
    "payAddress" TEXT,
    "payExtraId" TEXT,
    "expiresAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "providerCreatedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "providerError" TEXT,
    "providerCreateResponse" JSONB,
    "providerStatusResponse" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DevilPayPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DevilPayTransaction" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "providerTransactionId" TEXT NOT NULL,
    "transactionReference" TEXT,
    "amount" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "confirmationStatus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DevilPayTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DevilPayWebhookEvent" (
    "id" TEXT NOT NULL,
    "providerEventId" TEXT NOT NULL,
    "providerPaymentId" TEXT,
    "paymentId" TEXT,
    "eventType" TEXT NOT NULL,
    "processingStatus" "DevilPayWebhookStatus" NOT NULL DEFAULT 'RECEIVED',
    "signatureValid" BOOLEAN NOT NULL DEFAULT false,
    "payload" JSONB,
    "error" TEXT,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "DevilPayWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DevilPayProviderSetting" (
    "id" TEXT NOT NULL DEFAULT 'nowpayments',
    "providerName" TEXT NOT NULL DEFAULT 'NOWPayments',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "environment" "DevilPayEnvironment" NOT NULL DEFAULT 'TEST',
    "confirmationTarget" "DevilPayConfirmationTarget" NOT NULL DEFAULT 'FINISHED',
    "supportedCurrencies" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "DevilPayProviderSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DevilPayAuditLog" (
    "id" TEXT NOT NULL,
    "administratorId" TEXT,
    "administratorEmail" TEXT,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "metadata" JSONB,
    "ip" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentId" TEXT,

    CONSTRAINT "DevilPayAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashDeal" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantId" TEXT,
    "dealPriceCents" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "title" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlashDeal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DevilPayPayment_reference_key" ON "DevilPayPayment"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "DevilPayPayment_providerPaymentId_key" ON "DevilPayPayment"("providerPaymentId");

-- CreateIndex
CREATE INDEX "DevilPayPayment_orderId_idx" ON "DevilPayPayment"("orderId");

-- CreateIndex
CREATE INDEX "DevilPayPayment_status_createdAt_idx" ON "DevilPayPayment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DevilPayPayment_cryptocurrency_network_idx" ON "DevilPayPayment"("cryptocurrency", "network");

-- CreateIndex
CREATE INDEX "DevilPayPayment_createdAt_idx" ON "DevilPayPayment"("createdAt");

-- CreateIndex
CREATE INDEX "DevilPayPayment_environment_idx" ON "DevilPayPayment"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "DevilPayTransaction_providerTransactionId_key" ON "DevilPayTransaction"("providerTransactionId");

-- CreateIndex
CREATE INDEX "DevilPayTransaction_paymentId_idx" ON "DevilPayTransaction"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "DevilPayWebhookEvent_providerEventId_key" ON "DevilPayWebhookEvent"("providerEventId");

-- CreateIndex
CREATE INDEX "DevilPayWebhookEvent_processingStatus_receivedAt_idx" ON "DevilPayWebhookEvent"("processingStatus", "receivedAt");

-- CreateIndex
CREATE INDEX "DevilPayWebhookEvent_providerPaymentId_idx" ON "DevilPayWebhookEvent"("providerPaymentId");

-- CreateIndex
CREATE INDEX "DevilPayWebhookEvent_receivedAt_idx" ON "DevilPayWebhookEvent"("receivedAt");

-- CreateIndex
CREATE INDEX "DevilPayAuditLog_timestamp_idx" ON "DevilPayAuditLog"("timestamp");

-- CreateIndex
CREATE INDEX "DevilPayAuditLog_action_timestamp_idx" ON "DevilPayAuditLog"("action", "timestamp");

-- CreateIndex
CREATE INDEX "DevilPayAuditLog_paymentId_idx" ON "DevilPayAuditLog"("paymentId");

-- CreateIndex
CREATE INDEX "FlashDeal_isActive_startsAt_endsAt_idx" ON "FlashDeal"("isActive", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "FlashDeal_productId_idx" ON "FlashDeal"("productId");

-- AddForeignKey
ALTER TABLE "DevilPayPayment" ADD CONSTRAINT "DevilPayPayment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevilPayTransaction" ADD CONSTRAINT "DevilPayTransaction_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "DevilPayPayment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevilPayWebhookEvent" ADD CONSTRAINT "DevilPayWebhookEvent_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "DevilPayPayment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevilPayAuditLog" ADD CONSTRAINT "DevilPayAuditLog_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "DevilPayPayment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashDeal" ADD CONSTRAINT "FlashDeal_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashDeal" ADD CONSTRAINT "FlashDeal_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

