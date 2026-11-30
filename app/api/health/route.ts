import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Liveness probe: confirms that the Next.js process can answer requests.
// It intentionally does not expose environment variables or infrastructure details.
export async function GET() {
  return NextResponse.json({ status: "ok" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
