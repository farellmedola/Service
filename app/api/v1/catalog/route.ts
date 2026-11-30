import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { safeError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const platform = params.get("platform")?.trim().slice(0, 80);
  const category = params.get("category")?.trim().slice(0, 80);
  const search = params.get("q")?.trim().slice(0, 100);

  try {
    const services = await db.catalogService.findMany({
      where: {
        status: "ACTIVE",
        platform: { isActive: true, ...(platform ? { slug: platform } : {}) },
        category: { isActive: true, ...(category ? { slug: category } : {}) },
        ...(search ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        } : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        serviceType: true,
        fulfillmentMode: true,
        currency: true,
        basePrice: true,
        minQuantity: true,
        maxQuantity: true,
        requiresUrl: true,
        terms: true,
        platform: { select: { name: true, slug: true } },
        category: { select: { name: true, slug: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      take: 100,
    });

    return NextResponse.json(
      {
        services: services.map((service) => ({
          ...service,
          basePrice: service.basePrice?.toString() ?? null,
        })),
        count: services.length,
      },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    safeError(error);
    return NextResponse.json({ error: "Catalogue temporairement indisponible." }, { status: 500 });
  }
}
