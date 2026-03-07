-- CreateIndex
CREATE INDEX "Project_status_deletedAt_idx" ON "Project"("status", "deletedAt");

-- CreateIndex
CREATE INDEX "Project_contractAddress_chainId_idx" ON "Project"("contractAddress", "chainId");
