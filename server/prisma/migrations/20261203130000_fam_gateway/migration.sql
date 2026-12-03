-- FAM Gateway integration. Additive only: new tables, no existing table,
-- column, enum or row is altered or dropped.

-- CreateTable
CREATE TABLE "FamGatewayConfig" (
    "id" TEXT NOT NULL DEFAULT 'fam',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "environment" TEXT NOT NULL DEFAULT 'TEST',
    "endpoint" TEXT NOT NULL DEFAULT 'https://famgateway.in',
    "apiKeyEncrypted" TEXT,
    "apiKeyHint" TEXT,
    "inrPerUnit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "webhookUrl" TEXT,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamGatewayConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamTransaction" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "orderNumber" TEXT NOT NULL,
    "gatewayOrderId" TEXT NOT NULL,
    "checkoutUrl" TEXT,
    "transactionId" TEXT,
    "utr" TEXT,
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "amountInrPaise" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "gatewayStatus" TEXT,
    "customerRef" TEXT,
    "expiresAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamWebhookEvent" (
    "id" TEXT NOT NULL,
    "gatewayOrderId" TEXT,
    "eventType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "signatureValid" BOOLEAN NOT NULL DEFAULT false,
    "result" TEXT NOT NULL,
    "message" TEXT,
    "payload" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FamTransaction_gatewayOrderId_key" ON "FamTransaction"("gatewayOrderId");

-- CreateIndex
CREATE INDEX "FamTransaction_orderId_idx" ON "FamTransaction"("orderId");

-- CreateIndex
CREATE INDEX "FamTransaction_status_idx" ON "FamTransaction"("status");

-- CreateIndex
CREATE INDEX "FamTransaction_createdAt_idx" ON "FamTransaction"("createdAt");

-- CreateIndex
CREATE INDEX "FamWebhookEvent_gatewayOrderId_idx" ON "FamWebhookEvent"("gatewayOrderId");

-- CreateIndex
CREATE INDEX "FamWebhookEvent_createdAt_idx" ON "FamWebhookEvent"("createdAt");

-- AddForeignKey
ALTER TABLE "FamTransaction" ADD CONSTRAINT "FamTransaction_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
