CREATE TYPE "CampaignObjective" AS ENUM ('BRAND_AWARENESS', 'LEAD_GENERATION', 'WEBSITE_TRAFFIC', 'SALES', 'COMMUNITY_GROWTH', 'OTHER');
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'READY', 'ARCHIVED');
CREATE TABLE "Campaign" (
  "id" TEXT NOT NULL, "organizationId" TEXT NOT NULL, "createdById" TEXT NOT NULL,
  "name" TEXT NOT NULL, "objective" "CampaignObjective" NOT NULL,
  "channels" "ContentPlatform"[] NOT NULL DEFAULT ARRAY[]::"ContentPlatform"[],
  "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT', "budgetAmount" DECIMAL(14,2),
  "budgetCurrency" VARCHAR(3) NOT NULL DEFAULT 'USD', "startsAt" TIMESTAMP(3), "endsAt" TIMESTAMP(3),
  "landingUrl" TEXT, "notes" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Campaign_organizationId_status_updatedAt_idx" ON "Campaign"("organizationId", "status", "updatedAt");
CREATE INDEX "Campaign_organizationId_startsAt_endsAt_idx" ON "Campaign"("organizationId", "startsAt", "endsAt");
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
