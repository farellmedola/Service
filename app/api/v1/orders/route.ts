import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const createSchema = z.object({
  organizationId: z.string().min(1).max(64),
  serviceId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(1_000_000),
  targetUrl: z.string().trim().url().max(2048).optional(),
  customerNote: z.string().trim().max(1000).optional(),
}).strict();

function serializeOrder(order: {
  id: string;
  status: string;
  currency: string;
  totalAmount: Prisma.Decimal | null;
  customerNote: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    serviceName: string;
    serviceSlug: string;
    platformName: string;
    categoryName: string;
    fulfillmentMode: string;
    quantity: number;
    unitPrice: Prisma.Decimal | null;
    currency: string;
    targetUrl: string | null;
  }>;
  events?: Array<{ id: string; status: string; actorType: string; message: string | null; createdAt: Date }>;
}) {
  return {
    ...order,
    totalAmount: order.totalAmount?.toString() ?? null,
    items: order.items.map((item) => ({
      ...item,
      unitPrice: item.unitPrice?.toString() ?? null,
    })),
    ...(order.events ? { events: order.events } : {}),
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);

    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);

    const orders = await db.order.findMany({
      where: { organizationId },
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
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ orders: orders.map(serializeOrder), count: orders.length });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger les commandes.", 500);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || !/^[a-zA-Z0-9._:-]{8,100}$/.test(idempotencyKey)) {
    return jsonError("Un en-tête Idempotency-Key valide est obligatoire.", 400);
  }

  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données de commande invalides.", 400);

    const data = parsed.data;
    if (data.targetUrl) {
      try {
        const protocol = new URL(data.targetUrl).protocol;
        if (protocol !== "https:" && protocol !== "http:") {
          return jsonError("L'URL cible doit utiliser HTTP ou HTTPS.", 400);
        }
      } catch {
        return jsonError("URL cible invalide.", 400);
      }
    }

    const membership = await getOrganizationAccess(user.id, data.organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);

    const fingerprint = createHash("sha256")
      .update(JSON.stringify({
        organizationId: data.organizationId,
        serviceId: data.serviceId,
        quantity: data.quantity,
        targetUrl: data.targetUrl ?? null,
        customerNote: data.customerNote ?? null,
      }))
      .digest("hex");

    const existing = await db.order.findUnique({
      where: {
        organizationId_idempotencyKey: {
          organizationId: data.organizationId,
          idempotencyKey,
        },
      },
      include: {
        items: true,
        events: { orderBy: { createdAt: "asc" } },
      },
    });

    if (existing) {
      if (existing.requestFingerprint !== fingerprint) {
        return jsonError("Cette clé d'idempotence a déjà été utilisée pour une autre commande.", 409);
      }
      return NextResponse.json({ order: serializeOrder(existing), replayed: true });
    }

    const service = await db.catalogService.findFirst({
      where: {
        id: data.serviceId,
        status: "ACTIVE",
        platform: { isActive: true },
        category: { isActive: true },
      },
      include: {
        platform: { select: { name: true } },
        category: { select: { name: true } },
      },
    });

    if (!service) return jsonError("Prestation indisponible.", 404);
    if (service.minQuantity !== null && data.quantity < service.minQuantity) {
      return jsonError(`Quantité minimale : ${service.minQuantity}.`, 400);
    }
    if (service.maxQuantity !== null && data.quantity > service.maxQuantity) {
      return jsonError(`Quantité maximale : ${service.maxQuantity}.`, 400);
    }
    if (service.requiresUrl && !data.targetUrl) {
      return jsonError("Une URL cible est obligatoire pour cette prestation.", 400);
    }

    const totalAmount = service.basePrice
      ? new Prisma.Decimal(service.basePrice).mul(data.quantity)
      : null;

    const order = await db.order.create({
      data: {
        organizationId: data.organizationId,
        createdById: user.id,
        idempotencyKey,
        requestFingerprint: fingerprint,
        status: "PENDING_REVIEW",
        currency: service.currency,
        totalAmount,
        customerNote: data.customerNote,
        items: {
          create: {
            serviceId: service.id,
            serviceName: service.name,
            serviceSlug: service.slug,
            platformName: service.platform.name,
            categoryName: service.category.name,
            fulfillmentMode: service.fulfillmentMode,
            quantity: data.quantity,
            unitPrice: service.basePrice,
            currency: service.currency,
            targetUrl: data.targetUrl,
          },
        },
        events: {
          create: {
            status: "PENDING_REVIEW",
            actorType: "CUSTOMER",
            message: "Commande reçue et en attente de vérification.",
          },
        },
      },
      include: {
        items: true,
        events: { orderBy: { createdAt: "asc" } },
      },
    });

    return NextResponse.json({ order: serializeOrder(order), replayed: false }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      safeError(error);
      return jsonError("Une commande utilisant cette clé est déjà en cours de création. Réessayez avec la même clé.", 409);
    }
    safeError(error);
    return jsonError("Impossible de créer la commande.", 500);
  }
}
