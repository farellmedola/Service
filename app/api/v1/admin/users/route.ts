import { NextRequest, NextResponse } from "next/server";
import { Prisma, SystemRole } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("Authentification requise.", 401) } as const;
  if (user.systemRole !== "ADMIN") return { error: jsonError("Accès réservé aux administrateurs globaux.", 403) } as const;
  return { user } as const;
}

export async function GET() {
  try {
    const access = await requireAdmin();
    if ("error" in access) return access.error;
    const [users, audit] = await Promise.all([
      db.user.findMany({
        select: {
          id: true, name: true, email: true, systemRole: true, emailVerified: true, createdAt: true,
          _count: { select: { memberships: true, createdOrders: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      db.userAdminAudit.findMany({
        include: {
          actor: { select: { name: true, email: true } },
          targetUser: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);
    return NextResponse.json({ users, audit });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger les utilisateurs.", 500);
  }
}

const updateSchema = z.object({ systemRole: z.enum(["CUSTOMER", "STAFF"]) }).strict();

export async function PATCH(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const access = await requireAdmin();
    if ("error" in access) return access.error;
    const body = await request.json().catch(() => null) as { userId?: unknown; data?: unknown } | null;
    if (!body || typeof body.userId !== "string" || !body.data) return jsonError("Données invalides.", 400);
    if (body.userId === access.user.id) return jsonError("Vous ne pouvez pas modifier votre propre rôle.", 409);
    const parsed = updateSchema.safeParse(body.data);
    if (!parsed.success) return jsonError("Rôle demandé invalide.", 400);

    const target = await db.user.findUnique({ where: { id: body.userId }, select: { id: true, systemRole: true, emailVerified: true } });
    if (!target) return jsonError("Utilisateur introuvable.", 404);
    if (target.systemRole === "ADMIN") return jsonError("La modification d'un autre administrateur exige une procédure hors ligne.", 409);
    if (parsed.data.systemRole === "STAFF" && !target.emailVerified) {
      return jsonError("Le compte doit avoir une adresse e-mail vérifiée avant de recevoir un accès STAFF.", 409);
    }
    if (target.systemRole === parsed.data.systemRole) return NextResponse.json({ success: true, unchanged: true });

    const updated = await db.$transaction(async (tx) => {
      const changed = await tx.user.updateMany({
        where: { id: target.id, systemRole: target.systemRole },
        data: { systemRole: parsed.data.systemRole as SystemRole },
      });
      if (changed.count !== 1) throw new Error("ROLE_UPDATE_CONFLICT");
      const user = await tx.user.findUniqueOrThrow({
        where: { id: target.id },
        select: { id: true, name: true, email: true, systemRole: true },
      });
      await tx.userAdminAudit.create({
        data: {
          actorId: access.user.id,
          targetUserId: target.id,
          action: "SYSTEM_ROLE_CHANGED",
          details: { from: target.systemRole, to: parsed.data.systemRole },
        },
      });
      return user;
    });
    return NextResponse.json({ user: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "ROLE_UPDATE_CONFLICT") {
      return jsonError("Le rôle de cet utilisateur a changé entre-temps. Rechargez la liste puis réessayez.", 409);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError("Utilisateur introuvable.", 404);
    }
    safeError(error);
    return jsonError("Impossible de modifier ce rôle.", 500);
  }
}
