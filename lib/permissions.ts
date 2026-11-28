import "server-only";

import { MembershipRole } from "@prisma/client";
import { db } from "@/lib/db";

export async function getOrganizationAccess(userId: string, organizationId: string) {
  return db.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
    select: { id: true, role: true, organizationId: true },
  });
}

export async function hasAnyOrganizationRole(
  userId: string,
  organizationId: string,
  allowedRoles: MembershipRole[],
) {
  if (allowedRoles.length === 0) return false;
  const membership = await getOrganizationAccess(userId, organizationId);
  return membership !== null && allowedRoles.includes(membership.role);
}
