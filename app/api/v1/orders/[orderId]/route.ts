import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await params;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);

    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Commande introuvable.", 404);

    const order = await db.order.findFirst({
      where: { id: orderId, organizationId },
      select: {
        id: true,
        status: true,
        currency: true,
        totalAmount: true,
        customerNote: true,
        createdAt: true,
        updatedAt: true,
        items: {
          select: {
            id: true,
            serviceName: true,
            serviceSlug: true,
            platformName: true,
            categoryName: true,
            fulfillmentMode: true,
            quantity: true,
            unitPrice: true,
            currency: true,
            targetUrl: true,
          },
        },
        events: {
          select: { id: true, status: true, actorType: true, message: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!order) return jsonError("Commande introuvable.", 404);

    return NextResponse.json({
      order: {
        ...order,
        totalAmount: order.totalAmount?.toString() ?? null,
        items: order.items.map((item) => ({
          ...item,
          unitPrice: item.unitPrice?.toString() ?? null,
        })),
      },
    });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger cette commande.", 500);
  }
}
