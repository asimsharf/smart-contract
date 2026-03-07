-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "tokenAddress" TEXT;

-- CreateTable
CREATE TABLE "ProjectDeployment" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "tokenAddress" TEXT NOT NULL,
    "saleAddress" TEXT NOT NULL,
    "deployerAddress" TEXT NOT NULL,
    "tokenTxHash" TEXT,
    "saleTxHash" TEXT,
    "deployedBlock" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectDeployment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectDeployment_projectId_idx" ON "ProjectDeployment"("projectId");

-- CreateIndex
CREATE INDEX "ProjectDeployment_chainId_idx" ON "ProjectDeployment"("chainId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectDeployment_projectId_key" ON "ProjectDeployment"("projectId");

-- AddForeignKey
ALTER TABLE "ProjectDeployment" ADD CONSTRAINT "ProjectDeployment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
