import { createHash, randomBytes } from "node:crypto";
import { MembershipRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";
import { getOrganizationAccess } from "@/lib/permissions";

export const runtime = "nodejs";

const inviteSchema = z.object({
  email: z.string().trim().email().max(254),
  role: z.enum(["MANAGER", "MEMBER", "BILLING"]).default("MEMBER"),
}).strict();

const canManage = (role: MembershipRole) => role === "OWNER" || role === "ADMIN";

async function accessToOrganization(userId: string, organizationId: string, requireManager = false) {
  const membership = await getOrganizationAccess(userId, organizationId);
  if (!membership) return { error: jsonError("Organisation introuvable.", 404) } as const;
  if (requireManager && !canManage(membership.role)) {
    return { error: jsonError("Seuls le propriétaire et les administrateurs de l’organisation peuvent gérer les invitations.", 403) } as const;
  }
  return { membership } as const;
}

export async function GET(_request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await context.params;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = organizationId;
    const access = await accessToOrganization(user.id, organizationId);
    if ("error" in access) return access.error;

    const [members, invites] = await Promise.all([
      db.membership.findMany({
        where: { organizationId },
        select: {
          id: true, role: true, createdAt: true,
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      }),
      db.organizationInvite.findMany({
        where: { organizationId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
        select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    return NextResponse.json({ members, invites });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger l’équipe.", 500);
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await context.params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = organizationId;
    const access = await accessToOrganization(user.id, organizationId, true);
    if ("error" in access) return access.error;

    const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Adresse e-mail ou rôle invalide.", 400);
    const email = parsed.data.email.toLowerCase();

    const existingUser = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) {
      const existingMembership = await db.membership.findUnique({
        where: { userId_organizationId: { userId: existingUser.id, organizationId } },
        select: { id: true },
      });
      if (existingMembership) return jsonError("Cette personne appartient déjà à l’organisation.", 409);
    }

    const activeInvite = await db.organizationInvite.findFirst({
      where: { organizationId, email, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (activeInvite) return jsonError("Une invitation active existe déjà pour cette adresse.", 409);

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const invite = await db.organizationInvite.create({
      data: { organizationId, email, role: parsed.data.role, tokenHash, expiresAt, createdById: user.id },
      select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
    });
    const inviteUrl = new URL(`/invite/accept?token=${encodeURIComponent(token)}`, request.nextUrl.origin).toString();
    return NextResponse.json({
      invite,
      inviteUrl,
      delivery: "MANUAL",
      message: "Copiez ce lien et transmettez-le à la personne invitée. Aucun e-mail automatique n’est envoyé.",
    }, { status: 201 });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de créer l’invitation.", 500);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await context.params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = organizationId;
    const access = await accessToOrganization(user.id, organizationId, true);
    if ("error" in access) return access.error;
    const inviteId = request.nextUrl.searchParams.get("inviteId");
    if (!inviteId) return jsonError("inviteId est obligatoire.", 400);

    const result = await db.organizationInvite.updateMany({
      where: { id: inviteId, organizationId, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count !== 1) return jsonError("Invitation introuvable ou déjà clôturée.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de révoquer l’invitation.", 500);
  }
}
