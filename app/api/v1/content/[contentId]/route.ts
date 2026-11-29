import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const managers = ["OWNER", "ADMIN", "MANAGER"] as const;
const updateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  body: z.string().trim().min(1).max(10000).optional(),
  platform: z.enum(["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "MULTI_CHANNEL"]).optional(),
  status: z.enum(["DRAFT", "PLANNED", "CANCELLED"]).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
}).strict().refine(value => Object.keys(value).length > 0, "Aucune modification fournie");

export async function PATCH(request: NextRequest, context: { params: Promise<{ contentId: string }> }) {
  const { contentId } = await context.params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Modifications invalides.", 400);

    const current = await db.contentPost.findUnique({
      where: { id: contentId },
      select: { id: true, organizationId: true, createdById: true, status: true, scheduledAt: true },
    });
    if (!current) return jsonError("Contenu introuvable.", 404);

    const membership = await getOrganizationAccess(user.id, current.organizationId);
    if (!membership) return jsonError("Contenu introuvable.", 404);
    const canManage = managers.includes(membership.role as typeof managers[number]);
    if (current.createdById !== user.id && !canManage) {
      return jsonError("Vous ne pouvez modifier que vos contenus.", 403);
    }

    const data = parsed.data;
    const nextStatus = data.status ?? current.status;
    const nextDate = data.scheduledAt === undefined
      ? current.scheduledAt
      : data.scheduledAt ? new Date(data.scheduledAt) : null;

    if (nextStatus === "PLANNED" && !nextDate) {
      return jsonError("Une date est obligatoire pour planifier un contenu.", 400);
    }
    if (nextStatus === "PLANNED" && nextDate && nextDate.getTime() <= Date.now()) {
      return jsonError("La date de planification doit être dans le futur.", 400);
    }
    if (nextStatus === "DRAFT" && nextDate) {
      return jsonError("Un brouillon ne peut pas avoir de date de planification.", 400);
    }

    const post = await db.contentPost.update({
      where: { id: current.id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.body !== undefined ? { body: data.body } : {}),
        ...(data.platform !== undefined ? { platform: data.platform } : {}),
        status: nextStatus,
        scheduledAt: nextStatus === "DRAFT" ? null : nextDate,
      },
      select: { id: true, title: true, body: true, platform: true, status: true, scheduledAt: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ post });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de modifier ce contenu.", 500);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ contentId: string }> }) {
  const { contentId } = await context.params;
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const current = await db.contentPost.findUnique({
      where: { id: contentId },
      select: { id: true, organizationId: true, createdById: true },
    });
    if (!current) return jsonError("Contenu introuvable.", 404);

    const membership = await getOrganizationAccess(user.id, current.organizationId);
    if (!membership) return jsonError("Contenu introuvable.", 404);
    const canManage = managers.includes(membership.role as typeof managers[number]);
    if (current.createdById !== user.id && !canManage) {
      return jsonError("Vous ne pouvez supprimer que vos contenus.", 403);
    }

    await db.contentPost.delete({ where: { id: current.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de supprimer ce contenu.", 500);
  }
}
