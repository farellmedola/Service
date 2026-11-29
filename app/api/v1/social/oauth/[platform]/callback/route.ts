import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getOrganizationAccess } from "@/lib/permissions";
import { getSocialAdapter } from "@/lib/social/registry";
import { decryptSocialSecret, encryptSocialSecret, hashOAuthState } from "@/lib/social/crypto";
import type { SocialPlatformKey } from "@/lib/social/contracts";

export const runtime = "nodejs";
const allowed = ["facebook","instagram","tiktok","linkedin","youtube","x"];

function returnToApp(request: NextRequest,result:"connected"|"error",reason?:string) {
  const base = process.env.APP_URL || new URL(request.url).origin;
  const target = new URL("/social",base);
  target.searchParams.set(result,"1");
  if (reason) target.searchParams.set("reason",reason);
  return NextResponse.redirect(target);
}

export async function GET(request:NextRequest,context:{params:Promise<{platform:string}>}) {
  const { platform: routePlatform } = await context.params;
  const platform = routePlatform.toLowerCase();
  if (!allowed.includes(platform)) return returnToApp(request,"error","unsupported_platform");
  if (request.nextUrl.searchParams.has("error")) return returnToApp(request,"error","provider_denied");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || !state || code.length>4096 || state.length>256) return returnToApp(request,"error","invalid_callback");
  try {
    const record = await db.socialOAuthState.findUnique({where:{stateHash:hashOAuthState(state)}});
    if (!record || record.platform.toLowerCase()!==platform || record.expiresAt<=new Date() || record.consumedAt) {
      return returnToApp(request,"error","expired_or_invalid_state");
    }
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.id !== record.userId) return returnToApp(request,"error","session_mismatch");
    const membership = await getOrganizationAccess(currentUser.id,record.organizationId);
    if (!membership) return returnToApp(request,"error","organization_access_revoked");
    const consumed = await db.socialOAuthState.updateMany({
      where:{id:record.id,consumedAt:null,expiresAt:{gt:new Date()}},data:{consumedAt:new Date()},
    });
    if (consumed.count!==1) return returnToApp(request,"error","state_already_used");
    const adapter = getSocialAdapter(platform as SocialPlatformKey);
    if (!adapter) return returnToApp(request,"error","integration_unavailable");
    const tokens = await adapter.exchangeAuthorizationCode({
      code,redirectUri:record.redirectUri,codeVerifier:decryptSocialSecret(record.verifierEncrypted),
    });
    if (!tokens.accessToken || tokens.accessToken.length > 16384) throw new Error("Invalid access token response.");
    if (tokens.refreshToken && tokens.refreshToken.length > 16384) throw new Error("Invalid refresh token response.");
    if (!Array.isArray(tokens.scopes) || tokens.scopes.some(scope => typeof scope !== "string" || scope.length > 200)) {
      throw new Error("Invalid OAuth scopes response.");
    }
    if (tokens.expiresAt && !Number.isFinite(tokens.expiresAt.getTime())) throw new Error("Invalid token expiry.");
    const profile = await adapter.getAccountProfile(tokens);
    if (!profile.platformAccountId || profile.platformAccountId.length > 256 || !profile.username || profile.username.length > 200) {
      throw new Error("Incomplete account profile.");
    }
    for (const candidate of [profile.profileUrl, profile.avatarUrl]) {
      if (!candidate) continue;
      const parsedUrl = new URL(candidate);
      if (parsedUrl.protocol !== "https:") throw new Error("Social profile URLs must use HTTPS.");
    }
    await db.socialConnection.upsert({
      where:{organizationId_platform_platformAccountId:{organizationId:record.organizationId,platform:record.platform,platformAccountId:profile.platformAccountId}},
      create:{
        organizationId:record.organizationId,createdById:record.userId,platform:record.platform,
        platformAccountId:profile.platformAccountId,username:profile.username,
        displayName:profile.displayName??null,profileUrl:profile.profileUrl??null,avatarUrl:profile.avatarUrl??null,
        accessTokenEncrypted:encryptSocialSecret(tokens.accessToken),
        ...(tokens.refreshToken ? {refreshTokenEncrypted:encryptSocialSecret(tokens.refreshToken)} : {}),
        tokenExpiresAt:tokens.expiresAt??null,scopes:tokens.scopes,
      },
      update:{
        username:profile.username,displayName:profile.displayName??null,profileUrl:profile.profileUrl??null,avatarUrl:profile.avatarUrl??null,
        accessTokenEncrypted:encryptSocialSecret(tokens.accessToken),
        refreshTokenEncrypted:tokens.refreshToken?encryptSocialSecret(tokens.refreshToken):null,
        tokenExpiresAt:tokens.expiresAt??null,scopes:tokens.scopes,
      },
    });
    return returnToApp(request,"connected");
  } catch {
    return returnToApp(request,"error","connection_failed");
  }
}
