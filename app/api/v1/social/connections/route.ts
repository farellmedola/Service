import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";
import { createOAuthState, createPkcePair, encryptSocialSecret, hashOAuthState } from "@/lib/social/crypto";
import { getSocialAdapter, listSocialAdapters } from "@/lib/social/registry";
import type { SocialPlatformKey } from "@/lib/social/contracts";

export const runtime = "nodejs";
const platformSchema = z.enum(["facebook","instagram","tiktok","linkedin","youtube","x"]);
const managers = ["OWNER","ADMIN","MANAGER"] as const;

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.",401);
    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.",400);
    const membership = await getOrganizationAccess(user.id,organizationId);
    if (!membership) return jsonError("Organisation introuvable.",404);
    const accounts = await db.socialConnection.findMany({
      where:{organizationId},
      select:{id:true,platform:true,platformAccountId:true,username:true,displayName:true,profileUrl:true,avatarUrl:true,scopes:true,tokenExpiresAt:true,createdAt:true,updatedAt:true},
      orderBy:{createdAt:"desc"},
    });
    return NextResponse.json({accounts,availablePlatforms:listSocialAdapters()});
  } catch(error) {
    safeError(error);
    return jsonError("Impossible de charger les comptes sociaux.",500);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.",401);
    const parsed = z.object({organizationId:z.string().min(1).max(64),platform:platformSchema}).strict()
      .safeParse(await request.json().catch(()=>null));
    if (!parsed.success) return jsonError("Paramètres de connexion invalides.",400);
    const {organizationId,platform} = parsed.data;
    const membership = await getOrganizationAccess(user.id,organizationId);
    if (!membership) return jsonError("Organisation introuvable.",404);
    if (!managers.includes(membership.role as typeof managers[number])) return jsonError("Droits insuffisants pour connecter un compte.",403);
    const adapter = getSocialAdapter(platform as SocialPlatformKey);
    if (!adapter) return jsonError("Cette intégration officielle n’est pas encore configurée.",503);
    const appUrl = process.env.APP_URL;
    if (!appUrl) return jsonError("APP_URL doit être configurée avant d’activer OAuth.",503);
    const base = new URL(appUrl);
    if (process.env.NODE_ENV === "production" && base.protocol !== "https:") return jsonError("APP_URL doit utiliser HTTPS en production.",503);
    // Opportunistic cleanup: OAuth states are short-lived and must not accumulate indefinitely.
    await db.socialOAuthState.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { consumedAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        ],
      },
    });
    const state = createOAuthState();
    const pkce = createPkcePair();
    const redirectUri = new URL("/api/v1/social/oauth/"+platform+"/callback",base).toString();
    const scopes = [...adapter.supportedScopes];
    const stateRecord = await db.socialOAuthState.create({
      data:{
        stateHash:hashOAuthState(state),organizationId,userId:user.id,
        platform:platform.toUpperCase() as "FACEBOOK"|"INSTAGRAM"|"TIKTOK"|"LINKEDIN"|"YOUTUBE"|"X",
        redirectUri,verifierEncrypted:encryptSocialSecret(pkce.verifier),scopes,
        expiresAt:new Date(Date.now()+10*60*1000),
      },
      select:{id:true},
    });
    try {
      const authorizationUrl = await adapter.createAuthorizationUrl({
        organizationId,redirectUri,state,scopes,codeChallenge:pkce.challenge,codeChallengeMethod:"S256",
      });
      const destination = new URL(authorizationUrl);
      if (destination.protocol !== "https:") throw new Error("OAuth authorization URL must use HTTPS.");
      return NextResponse.json({authorizationUrl:destination.toString()});
    } catch(error) {
      await db.socialOAuthState.delete({where:{id:stateRecord.id}});
      throw error;
    }
  } catch(error) {
    safeError(error);
    return jsonError("Impossible de démarrer la connexion OAuth.",500);
  }
}
