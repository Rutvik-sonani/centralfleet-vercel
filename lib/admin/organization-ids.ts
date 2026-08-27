import { prisma } from '../prisma'

/** Duplicate organization rows can share one company name. Treat them as one company. */
export async function getRelatedOrganizationIds(organizationId: number): Promise<number[]> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true },
  })
  const orgName = organization?.name?.trim()
  if (!orgName) return [organizationId]

  const sameNameOrgs = await prisma.organization.findMany({
    where: { name: { equals: orgName, mode: 'insensitive' } },
    select: { id: true },
  })

  return Array.from(new Set(sameNameOrgs.map((org) => org.id).concat(organizationId)))
}

export function recordBelongsToOrganizations(
  organizationId: number | null | undefined,
  organizationIds: number[] | null
): boolean {
  if (!organizationIds) return true
  if (organizationId == null) return true
  return organizationIds.includes(organizationId)
}
