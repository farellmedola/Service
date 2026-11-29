import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Authentification requise.", 401);
    const organizationId = request.nextUrl.searchParams.get("organizationId")?.trim();
    if (!organizationId) return jsonError("organizationId est obligatoire.", 400);
    const membership = await getOrganizationAccess(user.id, organizationId);
    if (!membership) return jsonError("Organisation introuvable.", 404);

    const now = new Date();
    const [leadCounts, orderCounts, campaignCounts, contentCounts, pipelineValues, orderValues, dueFollowUps] = await Promise.all([
      db.lead.groupBy({ by: ["status"], where: { organizationId }, _count: { _all: true } }),
      db.order.groupBy({ by: ["status"], where: { organizationId }, _count: { _all: true } }),
      db.campaign.groupBy({ by: ["status"], where: { organizationId }, _count: { _all: true } }),
      db.contentPost.groupBy({ by: ["status"], where: { organizationId }, _count: { _all: true } }),
      db.lead.groupBy({
        by: ["currency"],
        where: { organizationId, status: { notIn: ["WON", "LOST"] }, estimatedValue: { not: null } },
        _sum: { estimatedValue: true },
      }),
      db.order.groupBy({
        by: ["currency"],
        where: { organizationId, status: { in: ["PAID", "QUEUED", "IN_PROGRESS", "COMPLETED", "PARTIALLY_COMPLETED"] } },
        _sum: { totalAmount: true },
      }),
      db.lead.count({
        where: { organizationId, nextFollowUpAt: { lte: now }, status: { notIn: ["WON", "LOST"] } },
      }),
    ]);

    const countMap = <T extends string>(rows: Array<{ status: T; _count: { _all: number } }>) =>
      Object.fromEntries(rows.map((row) => [row.status, row._count._all]));

    return NextResponse.json({
      generatedAt: now.toISOString(),
      leads: {
        byStatus: countMap(leadCounts),
        total: leadCounts.reduce((sum, row) => sum + row._count._all, 0),
        dueFollowUps,
        pipelineByCurrency: pipelineValues.map((row) => ({
          currency: row.currency,
          amount: row._sum.estimatedValue?.toString() ?? "0",
        })),
      },
      orders: {
        byStatus: countMap(orderCounts),
        total: orderCounts.reduce((sum, row) => sum + row._count._all, 0),
        processedAmountByCurrency: orderValues.map((row) => ({
          currency: row.currency,
          amount: row._sum.totalAmount?.toString() ?? "0",
        })),
      },
      campaigns: {
        byStatus: countMap(campaignCounts),
        total: campaignCounts.reduce((sum, row) => sum + row._count._all, 0),
      },
      content: {
        byStatus: countMap(contentCounts),
        total: contentCounts.reduce((sum, row) => sum + row._count._all, 0),
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    safeError(error);
    return jsonError("Impossible de charger les analyses.", 500);
  }
}
