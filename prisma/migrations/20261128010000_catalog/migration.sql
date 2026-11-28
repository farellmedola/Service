CREATE TYPE "CatalogServiceType" AS ENUM ('ORGANIC_GROWTH', 'PAID_ADVERTISING', 'CONTENT_PRODUCTION', 'ANALYTICS', 'CONSULTING', 'OTHER');
CREATE TYPE "CatalogServiceStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED');
CREATE TYPE "FulfillmentMode" AS ENUM ('MANUAL', 'API');

CREATE TABLE "Platform" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "policyUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Platform_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ServiceCategory" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ServiceCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CatalogService" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "platformId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "serviceType" "CatalogServiceType" NOT NULL,
  "status" "CatalogServiceStatus" NOT NULL DEFAULT 'DRAFT',
  "fulfillmentMode" "FulfillmentMode" NOT NULL DEFAULT 'MANUAL',
  "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
  "basePrice" DECIMAL(12,4),
  "minQuantity" INTEGER,
  "maxQuantity" INTEGER,
  "requiresUrl" BOOLEAN NOT NULL DEFAULT false,
  "terms" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CatalogService_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Platform_slug_key" ON "Platform"("slug");
CREATE INDEX "Platform_isActive_name_idx" ON "Platform"("isActive", "name");
CREATE UNIQUE INDEX "ServiceCategory_slug_key" ON "ServiceCategory"("slug");
CREATE INDEX "ServiceCategory_isActive_sortOrder_idx" ON "ServiceCategory"("isActive", "sortOrder");
CREATE UNIQUE INDEX "CatalogService_slug_key" ON "CatalogService"("slug");
CREATE INDEX "CatalogService_status_platformId_categoryId_idx" ON "CatalogService"("status", "platformId", "categoryId");
CREATE INDEX "CatalogService_status_sortOrder_name_idx" ON "CatalogService"("status", "sortOrder", "name");

ALTER TABLE "CatalogService" ADD CONSTRAINT "CatalogService_platformId_fkey"
  FOREIGN KEY ("platformId") REFERENCES "Platform"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CatalogService" ADD CONSTRAINT "CatalogService_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "ServiceCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
