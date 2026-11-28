import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";
const updateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  body: z.string().trim().min(1).max(10000).optional(),
  platform: z.enum(["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "MULTI_CHANNEL"]).optional(),
  status: z.enum(["DRAFT", "PLANNED", "CANCELLED"]).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
}).strict().refine(value => Object.keys(value).length > 0, "Aucune modification fournie");

export async function PATCH(request: NextRequest, context: { params: { contentId: string } }) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Modifications invalides.", 400);
    const current = await db.contentPost.findUnique({ where: { id: context.params.contentId }, select: { id: true, organizationId: true, status: true } });
    if (!current) return jsonError("Contenu introuvable.", 404);
    const membership = await getOrganizationAccess(user.id, current.organizationId);
    if (!membership) return jsonError("Contenu introuvable.", 404);
    const data = parsed.data;
    const nextStatus = data.status ?? current.status;
    const nextDate = data.scheduledAt === undefined ? undefined : data.scheduledAt ? new Date(data.scheduledAt) : null;
    if (nextStatus === "PLANNED" && nextDate === null) return jsonError("Une date est obligatoire pour planifier un contenu.", 400);
    if (nextStatus === "PLANNED" && nextDate === undefined) {
      const existing = await db.contentPost.findUnique({ where: { id: current.id }, select: { scheduledAt: true } });
      if (!existing?.scheduledAt) return jsonError("Une date est obligatoire pour planifier un contenu.", 400);
    }
    if (nextStatus === "DRAFT" && nextDate) return jsonError("Un brouillon ne peut pas avoir de date de planification.", 400);
    if (nextStatus === "CANCELLED" && data.scheduledAt === undefined) {
      // Preserve the original date for audit and calendar history.
    }
    const post = await db.contentPost.update({
      where: { id: current.id },
      data: { ...data, ...(data.scheduledAt !== undefined ? { scheduledAt: nextDate } : {}) },
      select: { id: true, title: true, body: true, platform: true, status: true, scheduledAt: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ post });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de modifier ce contenu.", 500);
  }
}

export async function DELETE(request: NextRequest, context: { params: { contentId: string } }) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const current = await db.contentPost.findUnique({ where: { id: context.params.contentId }, select: { id: true, organizationId: true } });
    if (!current) return jsonError("Contenu introuvable.", 404);
    const membership = await getOrganizationAccess(user.id, current.organizationId);
    if (!membership) return jsonError("Contenu introuvable.", 404);
    await db.contentPost.delete({ where: { id: current.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de supprimer ce contenu.", 500);
  }
}
