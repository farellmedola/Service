import { MembershipRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";
import { getOrganizationAccess } from "@/lib/permissions";

export const runtime = "nodejs";

const schema = z.object({ name: z.string().trim().min(2).max(100) }).strict();
const canManage = (role: MembershipRole) => role === "OWNER" || role === "ADMIN";

export async function GET(_request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await context.params;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    const organization = await db.organization.findUnique({
      where: { id: membership.organizationId },
      select: { id: true, name: true, slug: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ organization, role: membership.role });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger l’organisation.", 500);
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await context.params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    if (!canManage(membership.role)) return jsonError("Seuls le propriétaire et les administrateurs peuvent modifier l’organisation.", 403);

    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Le nom doit contenir entre 2 et 100 caractères.", 400);
    const updated = await db.organization.update({
      where: { id: membership.organizationId },
      data: { name: parsed.data.name },
      select: { id: true, name: true, slug: true, updatedAt: true },
    });
    return NextResponse.json({ organization: updated });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de mettre à jour l’organisation.", 500);
  }
}
