CREATE TYPE "SocialNetwork" AS ENUM ('FACEBOOK', 'INSTAGRAM', 'TIKTOK', 'LINKEDIN', 'YOUTUBE', 'X');
CREATE TABLE "SocialConnection" (
 "id" TEXT NOT NULL, "organizationId" TEXT NOT NULL, "createdById" TEXT NOT NULL,
 "platform" "SocialNetwork" NOT NULL, "platformAccountId" TEXT NOT NULL, "username" TEXT NOT NULL,
 "displayName" TEXT, "profileUrl" TEXT, "avatarUrl" TEXT, "accessTokenEncrypted" TEXT NOT NULL,
 "refreshTokenEncrypted" TEXT, "tokenExpiresAt" TIMESTAMP(3), "scopes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "SocialConnection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SocialConnection_organizationId_platform_platformAccountId_key" ON "SocialConnection"("organizationId","platform","platformAccountId");
CREATE INDEX "SocialConnection_organizationId_platform_idx" ON "SocialConnection"("organizationId","platform");
ALTER TABLE "SocialConnection" ADD CONSTRAINT "SocialConnection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SocialConnection" ADD CONSTRAINT "SocialConnection_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "SocialOAuthState" (
 "id" TEXT NOT NULL, "stateHash" VARCHAR(64) NOT NULL, "organizationId" TEXT NOT NULL, "userId" TEXT NOT NULL,
 "platform" "SocialNetwork" NOT NULL, "redirectUri" TEXT NOT NULL, "verifierEncrypted" TEXT NOT NULL,
 "scopes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "expiresAt" TIMESTAMP(3) NOT NULL, "consumedAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SocialOAuthState_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SocialOAuthState_stateHash_key" ON "SocialOAuthState"("stateHash");
CREATE INDEX "SocialOAuthState_userId_expiresAt_idx" ON "SocialOAuthState"("userId","expiresAt");
CREATE INDEX "SocialOAuthState_expiresAt_idx" ON "SocialOAuthState"("expiresAt");
ALTER TABLE "SocialOAuthState" ADD CONSTRAINT "SocialOAuthState_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SocialOAuthState" ADD CONSTRAINT "SocialOAuthState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
