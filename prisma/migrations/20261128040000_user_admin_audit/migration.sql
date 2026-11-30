CREATE TABLE "UserAdminAudit" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "targetUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserAdminAudit_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "UserAdminAudit_actorId_createdAt_idx" ON "UserAdminAudit"("actorId", "createdAt");
CREATE INDEX "UserAdminAudit_targetUserId_createdAt_idx" ON "UserAdminAudit"("targetUserId", "createdAt");
ALTER TABLE "UserAdminAudit" ADD CONSTRAINT "UserAdminAudit_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserAdminAudit" ADD CONSTRAINT "UserAdminAudit_targetUserId_fkey"
FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
