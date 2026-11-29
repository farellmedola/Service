import { OrderStatus, MembershipRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const transitionSchema = z.object({
  organizationId: z.string().min(1).max(64),
  status: z.nativeEnum(OrderStatus),
  message: z.string().trim().max(500).optional(),
}).strict();

const STAFF_ROLES: MembershipRole[] = ["OWNER", "ADMIN", "MANAGER"];

// PAID and REFUNDED are deliberately excluded: only verified payment/refund
// webhooks may produce those states once payment integrations are implemented.
const ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING_REVIEW: ["AWAITING_PAYMENT", "CANCELLED"],
  AWAITING_PAYMENT: ["CANCELLED"],
  QUEUED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "PARTIALLY_COMPLETED", "FAILED"],
  PARTIALLY_COMPLETED: ["COMPLETED", "FAILED"],
  FAILED: ["QUEUED", "CANCELLED"],
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const parsed = transitionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données de transition invalides.", 400);

    const { organizationId, status: nextStatus, message } = parsed.data;
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Commande introuvable.", 404);
    if (!STAFF_ROLES.includes(membership.role)) {
      return jsonError("Droits insuffisants : rôle responsable requis.", 403);
    }

    const result = await db.$transaction(async (tx) => {
      const current = await tx.order.findFirst({
        where: { id: orderId, organizationId },
        select: { id: true, status: true },
      });

      if (!current) return { kind: "not_found" as const };
      const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
      if (!allowed.includes(nextStatus)) {
        return {
          kind: "invalid_transition" as const,
          currentStatus: current.status,
        };
      }

      // Compare-and-set prevents two concurrent staff actions from overwriting
      // each other. The audit event is written in the same transaction.
      const updated = await tx.order.updateMany({
        where: {
          id: current.id,
          organizationId,
          status: current.status,
        },
        data: { status: nextStatus },
      });

      if (updated.count !== 1) return { kind: "conflict" as const };

      const event = await tx.orderEvent.create({
        data: {
          orderId: current.id,
          status: nextStatus,
          actorType: "STAFF",
          message: message || `Statut modifié : ${current.status} → ${nextStatus}.`,
        },
        select: { id: true, status: true, actorType: true, message: true, createdAt: true },
      });

      return { kind: "updated" as const, previousStatus: current.status, event };
    });

    if (result.kind === "not_found") return jsonError("Commande introuvable.", 404);
    if (result.kind === "conflict") {
      return jsonError("La commande a été modifiée simultanément. Rechargez-la avant de réessayer.", 409);
    }
    if (result.kind === "invalid_transition") {
      return NextResponse.json({
        error: "Transition de statut non autorisée.",
        currentStatus: result.currentStatus,
        requestedStatus: nextStatus,
      }, { status: 409 });
    }

    return NextResponse.json({
      orderId: orderId,
      previousStatus: result.previousStatus,
      status: result.event.status,
      event: result.event,
    });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de modifier le statut de cette commande.", 500);
  }
}
