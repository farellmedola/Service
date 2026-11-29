import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const createSchema = z.object({ name: z.string().trim().min(2).max(100) });

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);

    const memberships = await db.membership.findMany({
      where: { userId: user.id },
      include: { organization: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({
      organizations: memberships.map(({ organization, role }) => ({
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        role,
      })),
    });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger les organisations.", 500);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Nom d'organisation invalide.", 400);

    const baseSlug = parsed.data.name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace";
    const organization = await db.$transaction(async (tx) => {
      const created = await tx.organization.create({
        data: { name: parsed.data.name, slug: `${baseSlug}-${crypto.randomUUID().slice(0, 8)}` },
      });
      await tx.membership.create({
        data: { userId: user.id, organizationId: created.id, role: "OWNER" },
      });
      return created;
    });
    return NextResponse.json({ organization: { ...organization, role: "OWNER" } }, { status: 201 });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de créer l'organisation.", 500);
  }
}
