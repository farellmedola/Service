CREATE TYPE "ComplianceStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
ALTER TABLE "CatalogService" ADD COLUMN "complianceStatus" "ComplianceStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "CatalogService" ADD COLUMN "complianceNotes" TEXT;
ALTER TABLE "CatalogService" ADD COLUMN "complianceReviewedAt" TIMESTAMP(3);
ALTER TABLE "CatalogService" ADD COLUMN "complianceReviewedById" TEXT;
