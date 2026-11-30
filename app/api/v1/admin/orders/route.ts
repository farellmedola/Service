import { OrderStatus, SystemRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const statusSchema = z.nativeEnum(OrderStatus);
const transitionSchema = z.object({
  orderId: z.string().min(1).max(64),
  status: statusSchema,
  message: z.string().trim().max(500).optional(),
}).strict();

const ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING_REVIEW: ["AWAITING_PAYMENT", "CANCELLED"],
  AWAITING_PAYMENT: ["CANCELLED"],
  QUEUED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "PARTIALLY_COMPLETED", "FAILED"],
  PARTIALLY_COMPLETED: ["COMPLETED", "FAILED"],
  FAILED: ["QUEUED", "CANCELLED"],
};

async function requireStaff() {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("Authentification requise.", 401) } as const;
  if (user.systemRole !== SystemRole.STAFF && user.systemRole !== SystemRole.ADMIN) {
    return { error: jsonError("Accès réservé au personnel FARELL BOOST.", 403) } as const;
  }
  return { user } as const;
}

export async function GET(request: NextRequest) {
  try {
    const access = await requireStaff();
    if ("error" in access) return access.error;
    const rawStatus = request.nextUrl.searchParams.get("status");
    if (rawStatus && !statusSchema.safeParse(rawStatus).success) return jsonError("Filtre de statut invalide.", 400);

    const orders = await db.order.findMany({
      where: rawStatus ? { status: rawStatus as OrderStatus } : undefined,
      select: {
        id: true, status: true, currency: true, totalAmount: true, customerNote: true, createdAt: true, updatedAt: true,
        organization: { select: { id: true, name: true, slug: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        items: { select: { id: true, serviceName: true, platformName: true, categoryName: true, fulfillmentMode: true, quantity: true, unitPrice: true, currency: true, targetUrl: true } },
        events: { select: { id: true, status: true, actorType: true, message: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return NextResponse.json({
      orders: orders.map(order => ({
        ...order,
        totalAmount: order.totalAmount?.toString() ?? null,
        items: order.items.map(item => ({ ...item, unitPrice: item.unitPrice?.toString() ?? null })),
      })),
      count: orders.length,
      limit: 100,
    });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger la file de commandes.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const access = await requireStaff();
    if ("error" in access) return access.error;
    const parsed = transitionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données de traitement invalides.", 400);

    const { orderId, status: nextStatus, message } = parsed.data;
    const result = await db.$transaction(async tx => {
      const current = await tx.order.findUnique({ where: { id: orderId }, select: { id: true, status: true } });
      if (!current) return { kind: "not_found" as const };
      const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
      if (!allowed.includes(nextStatus)) return { kind: "invalid_transition" as const, currentStatus: current.status };
      const changed = await tx.order.updateMany({
        where: { id: current.id, status: current.status },
        data: { status: nextStatus },
      });
      if (changed.count !== 1) return { kind: "conflict" as const };
      const event = await tx.orderEvent.create({
        data: {
          orderId: current.id,
          status: nextStatus,
          actorType: "STAFF",
          message: message || `Traitement interne : ${current.status} → ${nextStatus}.`,
        },
        select: { id: true, status: true, actorType: true, message: true, createdAt: true },
      });
      return { kind: "updated" as const, previousStatus: current.status, event };
    });

    if (result.kind === "not_found") return jsonError("Commande introuvable.", 404);
    if (result.kind === "conflict") return jsonError("La commande a changé simultanément. Actualisez la file.", 409);
    if (result.kind === "invalid_transition") return NextResponse.json({ error: "Transition non autorisée.", currentStatus: result.currentStatus, requestedStatus: nextStatus }, { status: 409 });
    return NextResponse.json({ orderId, previousStatus: result.previousStatus, status: result.event.status, event: result.event });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de traiter cette commande.", 500);
  }
}
