import { NextRequest, NextResponse } from "next/server";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return jsonError("Origine de requête invalide.", 403);
  }
  return null;
}

export function safeError(error: unknown) {
  if (process.env.NODE_ENV !== "production" && error instanceof Error) {
    console.error(error);
  }
}
