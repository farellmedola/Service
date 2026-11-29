import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";
const managers = ["OWNER", "ADMIN", "MANAGER"] as const;
const updateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(254).nullable().optional(),
  phone: z.string().trim().min(5).max(30).nullable().optional(),
  company: z.string().trim().max(120).nullable().optional(),
  source: z.enum(["WEBSITE", "SOCIAL", "REFERRAL", "CAMPAIGN", "MANUAL", "OTHER"]).optional(),
  status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"]).optional(),
  estimatedValue: z.number().finite().nonnegative().max(100000000000).nullable().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  nextFollowUpAt: z.string().datetime().nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0);

const leadSelect = {
  id: true, name: true, email: true, phone: true, company: true, source: true,
  status: true, estimatedValue: true, currency: true, notes: true,
  nextFollowUpAt: true, createdAt: true, updatedAt: true,
  createdBy: { select: { id: true, name: true } },
};

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    if (!managers.includes(membership.role as typeof managers[number])) {
      return jsonError("Droits insuffisants pour modifier les prospects.", 403);
    }
    const existing = await db.lead.findFirst({ where: { id: leadId, organizationId } });
    if (!existing) return jsonError("Prospect introuvable.", 404);

    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données de modification invalides.", 400);
    const data = parsed.data;
    const nextEmail = data.email === undefined ? existing.email : data.email;
    const nextPhone = data.phone === undefined ? existing.phone : data.phone;
    if (!nextEmail && !nextPhone) return jsonError("Un e-mail ou un téléphone doit être conservé.", 400);

    const lead = await db.lead.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email?.toLowerCase() ?? null } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.company !== undefined ? { company: data.company } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.estimatedValue !== undefined ? { estimatedValue: data.estimatedValue } : {}),
        ...(data.currency !== undefined ? { currency: data.currency } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.nextFollowUpAt !== undefined ? { nextFollowUpAt: data.nextFollowUpAt ? new Date(data.nextFollowUpAt) : null } : {}),
      },
      select: leadSelect,
    });
    return NextResponse.json({ lead });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de modifier le prospect.", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    if (!managers.includes(membership.role as typeof managers[number])) {
      return jsonError("Droits insuffisants pour supprimer les prospects.", 403);
    }
    const result = await db.lead.deleteMany({ where: { id: leadId, organizationId } });
    if (!result.count) return jsonError("Prospect introuvable.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de supprimer le prospect.", 500);
  }
}
