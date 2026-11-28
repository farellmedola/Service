import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  organizationName: z.string().trim().min(2).max(100),
});

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  try {
    const rateLimit = await enforceRateLimit(request, "auth:register", 5, 60 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Trop de créations de compte depuis cette adresse. Réessaie plus tard." },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
      );
    }

    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Données invalides. Le mot de passe doit contenir au moins 12 caractères.", 400);

    const { name, organizationName } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (exists) return jsonError("Un compte existe déjà avec cette adresse e-mail.", 409);

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const baseSlug = organizationName.normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace";

    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { name, email, passwordHash } });
      const organization = await tx.organization.create({
        data: { name: organizationName, slug: `${baseSlug}-${created.id.slice(-6)}` },
      });
      await tx.membership.create({
        data: { userId: created.id, organizationId: organization.id, role: "OWNER" },
      });
      return created;
    });

    await createSession(user.id);
    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
    }, { status: 201 });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de créer le compte pour le moment.", 500);
  }
}
