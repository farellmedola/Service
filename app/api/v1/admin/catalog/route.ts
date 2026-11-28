import { CatalogServiceStatus, CatalogServiceType, FulfillmentMode, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const slugSchema = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const platformSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  policyUrl: z.string().url().max(2048).nullable().optional(),
  isActive: z.boolean().optional(),
}).strict();
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  description: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
}).strict();
const serviceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().min(10).max(2000),
  platformId: z.string().min(1).max(64),
  categoryId: z.string().min(1).max(64),
  serviceType: z.nativeEnum(CatalogServiceType),
  status: z.nativeEnum(CatalogServiceStatus).optional(),
  fulfillmentMode: z.nativeEnum(FulfillmentMode).optional(),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).optional(),
  basePrice: z.string().regex(/^\d{1,8}(\.\d{1,4})?$/).nullable().optional(),
  minQuantity: z.number().int().min(1).max(100000000).nullable().optional(),
  maxQuantity: z.number().int().min(1).max(100000000).nullable().optional(),
  requiresUrl: z.boolean().optional(),
  terms: z.string().trim().max(4000).nullable().optional(),
  complianceStatus: z.enum(["APPROVED", "REJECTED"]).optional(),
  complianceNotes: z.string().trim().min(10).max(2000).optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
}).strict();

async function requireStaff() {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("Authentification requise.", 401) } as const;
  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { id: true, systemRole: true },
  });
  if (!account || (account.systemRole !== "STAFF" && account.systemRole !== "ADMIN")) {
    return { error: jsonError("Accès réservé au personnel Farell Boost.", 403) } as const;
  }
  return { user: account } as const;
}

export async function GET() {
  try {
    const access = await requireStaff();
    if ("error" in access) return access.error;
    const [platforms, categories, services, audit] = await Promise.all([
      db.platform.findMany({ orderBy: { name: "asc" } }),
      db.serviceCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
      db.catalogService.findMany({
        include: { platform: { select: { name: true } }, category: { select: { name: true } } },
        orderBy: [{ updatedAt: "desc" }],
        take: 200,
      }),
      db.catalogAdminAudit.findMany({
        include: { actor: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);
    return NextResponse.json({
      platforms,
      categories,
      services: services.map((service) => ({
        ...service,
        basePrice: service.basePrice?.toString() ?? null,
      })),
      audit,
    });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger l'administration du catalogue.", 500);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const access = await requireStaff();
    if ("error" in access) return access.error;
    const body = await request.json().catch(() => null) as { kind?: unknown; data?: unknown } | null;
    if (!body || typeof body.kind !== "string" || !body.data) return jsonError("Données invalides.", 400);

    if (body.kind === "platform") {
      const parsed = platformSchema.safeParse(body.data);
      if (!parsed.success) return jsonError("Données de plateforme invalides.", 400);
      const created = await db.$transaction(async (tx) => {
        const entity = await tx.platform.create({ data: parsed.data });
        await tx.catalogAdminAudit.create({ data: {
          actorId: access.user.id, action: "CREATE", entityType: "PLATFORM", entityId: entity.id,
          details: { name: entity.name, slug: entity.slug },
        }});
        return entity;
      });
      return NextResponse.json({ platform: created }, { status: 201 });
    }

    if (body.kind === "category") {
      const parsed = categorySchema.safeParse(body.data);
      if (!parsed.success) return jsonError("Données de catégorie invalides.", 400);
      const created = await db.$transaction(async (tx) => {
        const entity = await tx.serviceCategory.create({ data: parsed.data });
        await tx.catalogAdminAudit.create({ data: {
          actorId: access.user.id, action: "CREATE", entityType: "CATEGORY", entityId: entity.id,
          details: { name: entity.name, slug: entity.slug },
        }});
        return entity;
      });
      return NextResponse.json({ category: created }, { status: 201 });
    }

    if (body.kind === "service") {
      const parsed = serviceSchema.safeParse(body.data);
      if (!parsed.success) return jsonError("Données de prestation invalides.", 400);
      const data = parsed.data;
      if (data.complianceStatus || data.complianceNotes) return jsonError("La conformité ne peut être définie qu’au moyen du contrôle administrateur.", 400);
      if (data.minQuantity != null && data.maxQuantity != null && data.minQuantity > data.maxQuantity) {
        return jsonError("La quantité minimale ne peut pas dépasser la quantité maximale.", 400);
      }
      if (data.status === "ACTIVE") return jsonError("Une prestation doit être créée en brouillon puis validée séparément avant activation.", 400);
      const [platform, category] = await Promise.all([
        db.platform.findUnique({ where: { id: data.platformId } }),
        db.serviceCategory.findUnique({ where: { id: data.categoryId } }),
      ]);
      if (!platform || !category) return jsonError("Plateforme ou catégorie introuvable.", 400);
      const { basePrice, ...rest } = data;
      const created = await db.$transaction(async (tx) => {
        const entity = await tx.catalogService.create({
          data: { ...rest, basePrice: basePrice ? new Prisma.Decimal(basePrice) : null, status: "DRAFT" },
        });
        await tx.catalogAdminAudit.create({ data: {
          actorId: access.user.id, action: "CREATE", entityType: "SERVICE", entityId: entity.id,
          details: { name: entity.name, slug: entity.slug, status: entity.status },
        }});
        return entity;
      });
      return NextResponse.json({ service: { ...created, basePrice: created.basePrice?.toString() ?? null } }, { status: 201 });
    }

    return jsonError("Type de ressource non pris en charge.", 400);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("Ce slug existe déjà.", 409);
    }
    safeError(error);
    return jsonError("Impossible de créer cette ressource.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const access = await requireStaff();
    if ("error" in access) return access.error;
    const body = await request.json().catch(() => null) as { kind?: unknown; id?: unknown; data?: unknown } | null;
    if (!body || typeof body.kind !== "string" || typeof body.id !== "string" || !body.data) {
      return jsonError("Identifiant et données de mise à jour obligatoires.", 400);
    }

    if (body.kind === "platform") {
      const parsed = platformSchema.partial().strict().safeParse(body.data);
      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return jsonError("Mise à jour invalide.", 400);
      const updated = await db.$transaction(async (tx) => {
        const entity = await tx.platform.update({ where: { id: body.id as string }, data: parsed.data });
        await tx.catalogAdminAudit.create({ data: {
          actorId: access.user.id, action: "UPDATE", entityType: "PLATFORM", entityId: entity.id,
          details: parsed.data,
        }});
        return entity;
      });
      return NextResponse.json({ platform: updated });
    }

    if (body.kind === "category") {
      const parsed = categorySchema.partial().strict().safeParse(body.data);
      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return jsonError("Mise à jour invalide.", 400);
      const updated = await db.$transaction(async (tx) => {
        const entity = await tx.serviceCategory.update({ where: { id: body.id as string }, data: parsed.data });
        await tx.catalogAdminAudit.create({ data: {
          actorId: access.user.id, action: "UPDATE", entityType: "CATEGORY", entityId: entity.id,
          details: parsed.data,
        }});
        return entity;
      });
      return NextResponse.json({ category: updated });
    }

    if (body.kind === "service") {
      const parsed = serviceSchema.partial().strict().safeParse(body.data);
      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return jsonError("Mise à jour invalide.", 400);
      const data = parsed.data;
      if (data.complianceNotes && !data.complianceStatus) return jsonError("Une note de conformité doit accompagner une décision de contrôle.", 400);
      if (data.minQuantity != null && data.maxQuantity != null && data.minQuantity > data.maxQuantity) {
        return jsonError("La quantité minimale ne peut pas dépasser la quantité maximale.", 400);
      }
      if (data.complianceStatus) {
        if (access.user.systemRole !== "ADMIN") return jsonError("Seul un administrateur global peut valider la conformité.", 403);
        if (!data.complianceNotes) return jsonError("Une note de contrôle d’au moins 10 caractères est obligatoire.", 400);
        const current = await db.catalogService.findUnique({ where: { id: body.id }, include: { platform: true } });
        if (!current) return jsonError("Prestation introuvable.", 404);
        if (data.complianceStatus === "APPROVED" && (!current.platform.policyUrl?.trim() || !current.terms?.trim())) return jsonError("Renseignez la politique officielle et les conditions avant validation.", 409);
      }
      if (data.status === "ACTIVE") {
        if (access.user.systemRole !== "ADMIN") {
          return jsonError("Seul un administrateur global peut approuver et activer une prestation.", 403);
        }
        const current = await db.catalogService.findUnique({
          where: { id: body.id },
          include: { platform: true, category: true },
        });
        if (!current) return jsonError("Prestation introuvable.", 404);
        if (!current.platform.isActive || !current.category.isActive) {
          return jsonError("Activez d'abord la plateforme et la catégorie.", 409);
        }
        if (!current.platform.policyUrl?.trim()) {
          return jsonError("L'URL officielle des politiques de la plateforme doit être renseignée avant activation.", 409);
        }
        if (!current.terms?.trim()) {
          return jsonError("Des conditions de prestation doivent être renseignées avant activation.", 409);
        }
        if (current.complianceStatus !== "APPROVED") return jsonError("La conformité doit être approuvée avant activation.", 409);
      }
      const { basePrice, ...rest } = data;
      const updated = await db.$transaction(async (tx) => {
        const entity = await tx.catalogService.update({
          where: { id: body.id as string },
          data: {
            ...rest,
            ...(data.complianceStatus ? { complianceReviewedAt: new Date(), complianceReviewedById: access.user.id } : {}),
            ...(basePrice !== undefined ? { basePrice: basePrice ? new Prisma.Decimal(basePrice) : null } : {}),
          },
        });
        await tx.catalogAdminAudit.create({ data: {
          actorId: access.user.id, action: "UPDATE", entityType: "SERVICE", entityId: entity.id,
          details: { ...rest, ...(basePrice !== undefined ? { basePrice } : {}), ...(data.complianceStatus ? { complianceStatus: data.complianceStatus, complianceNotes: data.complianceNotes } : {}) },
        }});
        return entity;
      });
      return NextResponse.json({ service: { ...updated, basePrice: updated.basePrice?.toString() ?? null } });
    }

    return jsonError("Type de ressource non pris en charge.", 400);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("Ce slug existe déjà.", 409);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError("Ressource introuvable.", 404);
    }
    safeError(error);
    return jsonError("Impossible de mettre à jour cette ressource.", 500);
  }
}
