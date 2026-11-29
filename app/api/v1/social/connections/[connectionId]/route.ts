import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

export async function DELETE(request:NextRequest,context:{params:Promise<{connectionId:string}>}) {
  const { connectionId } = await context.params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.",401);
    const connection = await db.socialConnection.findUnique({
      where:{id:connectionId},select:{id:true,organizationId:true},
    });
    if (!connection) return jsonError("Compte social introuvable.",404);
    const membership = await getOrganizationAccess(user.id,connection.organizationId);
    if (!membership) return jsonError("Compte social introuvable.",404);
    if (!["OWNER","ADMIN","MANAGER"].includes(membership.role)) return jsonError("Droits insuffisants.",403);
    await db.socialConnection.delete({where:{id:connection.id}});
    return NextResponse.json({success:true});
  } catch(error) {
    safeError(error);
    return jsonError("Impossible de déconnecter ce compte.",500);
  }
}
