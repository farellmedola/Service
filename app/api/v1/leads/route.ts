import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const managers = ["OWNER", "ADMIN", "MANAGER"] as const;
const sources = ["WEBSITE", "SOCIAL", "REFERRAL", "CAMPAIGN", "MANUAL", "OTHER"] as const;
const statuses = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"] as const;
const leadSelect = {
  id: true, name: true, email: true, phone: true, company: true, source: true,
  status: true, estimatedValue: true, currency: true, notes: true,
  nextFollowUpAt: true, createdAt: true, updatedAt: true,
  createdBy: { select: { id: true, name: true } },
};

const createSchema = z.object({
  organizationId: z.string().min(1).max(64),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).nullable().optional(),
  phone: z.string().trim().min(5).max(30).nullable().optional(),
  company: z.string().trim().max(120).nullable().optional(),
  source: z.enum(sources).default("MANUAL"),
  status: z.enum(statuses).default("NEW"),
  estimatedValue: z.number().finite().nonnegative().max(100000000000).nullable().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).default("XAF"),
  notes: z.string().trim().max(5000).nullable().optional(),
  nextFollowUpAt: z.string().datetime().nullable().optional(),
}).strict().superRefine((value, ctx) => {
  if (!value.email && !value.phone) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Un e-mail ou un téléphone est requis.", path: ["email"] });
  }
});

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);

    const leads = await db.lead.findMany({
      where: { organizationId },
      select: leadSelect,
      orderBy: { updatedAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ leads, count: leads.length });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger les prospects.", 500);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données du prospect invalides. Un e-mail ou un téléphone est requis.", 400);
    const data = parsed.data;
    const membership = await getOrganizationAccess(user.id, data.organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    if (!managers.includes(membership.role as typeof managers[number])) {
      return jsonError("Droits insuffisants pour gérer les prospects.", 403);
    }

    const lead = await db.lead.create({
      data: {
        organizationId: data.organizationId,
        createdById: user.id,
        name: data.name,
        email: data.email?.toLowerCase() ?? null,
        phone: data.phone ?? null,
        company: data.company ?? null,
        source: data.source,
        status: data.status,
        estimatedValue: data.estimatedValue ?? null,
        currency: data.currency,
        notes: data.notes ?? null,
        nextFollowUpAt: data.nextFollowUpAt ? new Date(data.nextFollowUpAt) : null,
      },
      select: leadSelect,
    });
    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible d’enregistrer le prospect.", 500);
  }
}
