import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
}).strict();

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    return NextResponse.json({ profile: { id: user.id, name: user.name, email: user.email, systemRole: user.systemRole } });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger le profil.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Le nom doit contenir entre 2 et 80 caractères.", 400);

    const updated = await db.user.update({
      where: { id: user.id },
      data: { name: parsed.data.name },
      select: { id: true, name: true, email: true, systemRole: true },
    });
    return NextResponse.json({ profile: updated });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de mettre à jour le profil.", 500);
  }
}
