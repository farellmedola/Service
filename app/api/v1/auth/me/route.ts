import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, systemRole: user.systemRole } });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de vérifier la session.", 500);
  }
}
