CREATE TYPE "ContentPlatform" AS ENUM ('FACEBOOK', 'INSTAGRAM', 'TIKTOK', 'LINKEDIN', 'YOUTUBE', 'X', 'MULTI_CHANNEL');
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PLANNED', 'CANCELLED');

CREATE TABLE "ContentPost" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "platform" "ContentPlatform" NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "scheduledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContentPost_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ContentPost_organizationId_scheduledAt_idx" ON "ContentPost"("organizationId", "scheduledAt");
CREATE INDEX "ContentPost_organizationId_status_updatedAt_idx" ON "ContentPost"("organizationId", "status", "updatedAt");
ALTER TABLE "ContentPost" ADD CONSTRAINT "ContentPost_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContentPost" ADD CONSTRAINT "ContentPost_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
