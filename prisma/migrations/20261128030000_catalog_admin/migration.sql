CREATE TYPE "SystemRole" AS ENUM ('CUSTOMER', 'STAFF', 'ADMIN');
ALTER TABLE "User" ADD COLUMN "systemRole" "SystemRole" NOT NULL DEFAULT 'CUSTOMER';

CREATE TABLE "CatalogAdminAudit" (
  "id" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CatalogAdminAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CatalogAdminAudit_entityType_entityId_createdAt_idx"
  ON "CatalogAdminAudit"("entityType", "entityId", "createdAt");
CREATE INDEX "CatalogAdminAudit_actorId_createdAt_idx"
  ON "CatalogAdminAudit"("actorId", "createdAt");

ALTER TABLE "CatalogAdminAudit" ADD CONSTRAINT "CatalogAdminAudit_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
