-- CreateTable
CREATE TABLE "IndexedBlockProgress" (
    "id" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "saleAddress" TEXT NOT NULL,
    "lastBlock" BIGINT NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IndexedBlockProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IndexedEvent" (
    "id" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "saleAddress" TEXT NOT NULL,
    "txHash" TEXT NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "buyer" TEXT NOT NULL,
    "ethAmount" TEXT NOT NULL,
    "tokenAmount" TEXT NOT NULL,
    "projectId" TEXT,
    "reconciledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IndexedEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IndexedBlockProgress_chainId_idx" ON "IndexedBlockProgress"("chainId");

-- CreateIndex
CREATE UNIQUE INDEX "IndexedBlockProgress_chainId_saleAddress_key" ON "IndexedBlockProgress"("chainId", "saleAddress");

-- CreateIndex
CREATE INDEX "IndexedEvent_chainId_saleAddress_idx" ON "IndexedEvent"("chainId", "saleAddress");

-- CreateIndex
CREATE INDEX "IndexedEvent_txHash_idx" ON "IndexedEvent"("txHash");

-- CreateIndex
CREATE INDEX "IndexedEvent_projectId_idx" ON "IndexedEvent"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "IndexedEvent_chainId_txHash_logIndex_key" ON "IndexedEvent"("chainId", "txHash", "logIndex");
