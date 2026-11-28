import "server-only";

import { MembershipRole } from "@prisma/client";
import { db } from "@/lib/db";

const ROLE_RANK: Record<MembershipRole, number> = {
  OWNER: 50,
  ADMIN: 40,
  MANAGER: 30,
  MEMBER: 20,
  BILLING: 10,
};

export async function getOrganizationAccess(userId: string, organizationId: string) {
  return db.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
    select: { id: true, role: true, organizationId: true },
  });
}

export async function hasOrganizationRole(
  userId: string,
  organizationId: string,
  minimumRole: MembershipRole,
) {
  const membership = await getOrganizationAccess(userId, organizationId);
  if (!membership) return false;
  return ROLE_RANK[membership.role] >= ROLE_RANK[minimumRole];
}
