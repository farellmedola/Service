import { NextRequest, NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth";
import { assertSameOrigin, safeError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try {
    await destroyCurrentSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    safeError(error);
    return NextResponse.json({ error: "Impossible de fermer la session." }, { status: 500 });
  }
}
