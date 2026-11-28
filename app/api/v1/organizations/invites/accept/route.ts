import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

const schema = z.object({ token: z.string().min(32).max(128) }).strict();

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Connectez-vous avec l’adresse invitée pour accepter cette invitation.", 401);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError("Lien d’invitation invalide.", 400);

    const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
    const invite = await db.organizationInvite.findUnique({
      where: { tokenHash },
      select: { id: true, organizationId: true, email: true, role: true, expiresAt: true, acceptedAt: true, revokedAt: true },
    });
    if (!invite) return jsonError("Invitation introuvable ou lien invalide.", 404);
    if (invite.acceptedAt || invite.revokedAt || invite.expiresAt <= new Date()) {
      return jsonError("Cette invitation a expiré, a été révoquée ou a déjà été utilisée.", 410);
    }
    if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
      return jsonError("Connectez-vous avec l’adresse e-mail à laquelle cette invitation a été adressée.", 403);
    }

    const account = await db.user.findUnique({ where: { id: user.id }, select: { emailVerified: true } });
    if (!account?.emailVerified) {
      return jsonError("L’adresse e-mail de ce compte n’est pas vérifiée. L’acceptation d’une invitation exige une adresse vérifiée.", 403);
    }

    await db.$transaction(async (tx) => {
      const claimed = await tx.organizationInvite.updateMany({
        where: { id: invite.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { acceptedAt: new Date() },
      });
      if (claimed.count !== 1) throw new Error("INVITE_ALREADY_CLAIMED");
      const existing = await tx.membership.findUnique({
        where: { userId_organizationId: { userId: user.id, organizationId: invite.organizationId } },
        select: { id: true },
      });
      if (existing) throw new Error("ALREADY_MEMBER");
      await tx.membership.create({
        data: { userId: user.id, organizationId: invite.organizationId, role: invite.role },
      });
    });

    return NextResponse.json({ success: true, organizationId: invite.organizationId });
  } catch (error) {
    if (error instanceof Error && error.message === "INVITE_ALREADY_CLAIMED") {
      return jsonError("Cette invitation vient d’être utilisée ou clôturée.", 409);
    }
    if (error instanceof Error && error.message === "ALREADY_MEMBER") {
      return jsonError("Vous êtes déjà membre de cette organisation.", 409);
    }
    safeError(error);
    return jsonError("Impossible d’accepter cette invitation.", 500);
  }
}
