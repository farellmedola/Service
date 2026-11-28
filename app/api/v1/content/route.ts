import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const platforms = ["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "MULTI_CHANNEL"] as const;
const createSchema = z.object({
  organizationId: z.string().min(1).max(64),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(1).max(10000),
  platform: z.enum(platforms),
  status: z.enum(["DRAFT", "PLANNED"]).default("DRAFT"),
  scheduledAt: z.string().datetime().optional().nullable(),
}).strict();

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    const posts = await db.contentPost.findMany({
      where: { organizationId },
      select: { id: true, title: true, body: true, platform: true, status: true, scheduledAt: true, createdAt: true, updatedAt: true, createdBy: { select: { id: true, name: true } } },
      orderBy: [{ scheduledAt: "asc" }, { updatedAt: "desc" }],
      take: 200,
    });
    return NextResponse.json({ posts, count: posts.length });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger le calendrier éditorial.", 500);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données de contenu invalides.", 400);
    const data = parsed.data;
    const membership = await getOrganizationAccess(user.id, data.organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);
    if (data.status === "PLANNED" && !data.scheduledAt) return jsonError("Une date est obligatoire pour planifier un contenu.", 400);
    if (data.status === "PLANNED" && data.scheduledAt && new Date(data.scheduledAt).getTime() <= Date.now()) return jsonError("La date de planification doit être dans le futur.", 400);
    if (data.status === "DRAFT" && data.scheduledAt) return jsonError("Un brouillon ne peut pas avoir de date de planification.", 400);
    const post = await db.contentPost.create({
      data: {
        organizationId: data.organizationId,
        createdById: user.id,
        title: data.title,
        body: data.body,
        platform: data.platform,
        status: data.status,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      },
      select: { id: true, title: true, body: true, platform: true, status: true, scheduledAt: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible d’enregistrer ce contenu.", 500);
  }
}
